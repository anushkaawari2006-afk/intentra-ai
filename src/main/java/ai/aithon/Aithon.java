package ai.aithon;

import jakarta.persistence.*;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@SpringBootApplication
public class Aithon {
    public static void main(String[] args) { SpringApplication.run(Aithon.class,args); }

    @Bean
    org.springframework.security.core.userdetails.UserDetailsService users(Passports registry,@Value("${OPERATOR_PASSWORD}") String admin,
                                     @Value("${AGENT_PASSWORD}") String token, @Value("${BYTECART_PAIR:}") String pairing) {
        if (admin.length()<12 || token.length()<12 || admin.equals(token))
            throw new IllegalArgumentException("Use two different secrets of at least 12 characters");
        var encoder = new BCryptPasswordEncoder();
        var local = new InMemoryUserDetailsManager(
            User.withUsername("operator").password("{bcrypt}"+encoder.encode(admin)).roles("OPERATOR").build(),
            User.withUsername("atlas").password("{bcrypt}"+encoder.encode(token)).roles("AGENT").build());
        if (!pairing.isEmpty()) {
            if (!pairing.matches("[a-f0-9]{64}") || pairing.equals(token) || pairing.equals(admin))
                throw new IllegalArgumentException("Invalid ByteCart pairing credential");
            local.createUser(User.withUsername("bytecart-atlas").password("{bcrypt}"+encoder.encode(pairing)).roles("AGENT").build());
        }
        return username -> {
            if(!username.startsWith("AG-"))return local.loadUserByUsername(username);
            Passport p=registry.findByAgentId(username).filter(x->x.agentId.equals(username))
                .orElseThrow(()->new org.springframework.security.core.userdetails.UsernameNotFoundException("Unknown agent"));
            return User.withUsername(p.agentId).password(p.credentialHash).roles("AGENT").build();
        };
    }

    @Bean
    SecurityFilterChain access(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(a -> a.requestMatchers(org.springframework.http.HttpMethod.POST,"/api/v1/check").permitAll()
            .requestMatchers("/sample/**").hasRole("AGENT")
            .anyRequest().hasRole("OPERATOR"))
            .httpBasic(Customizer.withDefaults())
            .csrf(c -> c.ignoringRequestMatchers(r -> ("/api/v1/check".equals(r.getRequestURI()) && r.getHeader("X-Intentra-Key")!=null) || Set.of("/api/console","/api/passports","/api/apps").contains(r.getRequestURI())
                && "console".equals(r.getHeader("X-Aithon")) && "application/json".equals(r.getContentType())))
            .build();
    }
}

@Entity
class Decision {
    @Id @GeneratedValue(strategy=GenerationType.UUID) public UUID id;
    @Column(name="event_time") public long at;
    public int actor, operation, rate, repeats, risk;
    @Column(name="policy_level") public int level;
    public String outcome, reason, source;
    public Integer amount;
}
@Entity
class Policy {
    @Id public int id=1;
    @Version public Long version;
    @Column(name="policy_level") public int level=50;
    public int disabledMask;
    boolean disabled(int actor) {return (disabledMask & (1<<actor))!=0;}
}
interface Events extends JpaRepository<Decision,UUID> {
    List<Decision> findTop4000ByOrderByAtDesc();
    interface Count { String getResult(); long getQty(); }
    @org.springframework.data.jpa.repository.Query("select d.outcome as result, count(d) as qty from Decision d where d.source=:source and d.actor=0 group by d.outcome")
    List<Count> grouped(@org.springframework.data.repository.query.Param("source") String source);
    List<Decision> findTop5BySourceAndActorOrderByAtDesc(String source,int actor);
}
interface Policies extends JpaRepository<Policy,Integer> {}

@RestController
class Console {
    record Input(String type,int actor,int operation,int rate,int repeats,int level,int amount,Boolean revoked) {}
    record Analysis(boolean unusual) {}
    record View(int level,List<Integer> disabled,List<Decision> log,List<Passport.Summary> registry) {}
    private final Passports registry;

    @PostMapping("/api/passports")
    @Transactional
    public Passport.Issued register(@RequestBody Passport.Request input){
        return Passport.issue(input,registry);
    }

    private Passport locked(int actor){
        return registry.lockNumber(actor-3).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST));
    }
    private final Events events;
    private final Policies policies;
    private final StringRedisTemplate counters;
    private final RestClient model;

    Console(Passports registry,Events events, Policies policies, StringRedisTemplate counters,
            @Value("${MODEL_URL:http://127.0.0.1:8000}") String url) {
        this.registry=registry;
        this.events=events;
        this.policies=policies;
        this.counters=counters;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setReadTimeout(Duration.ofMillis(700));
        factory.setConnectTimeout(Duration.ofMillis(300));
        model=RestClient.builder().baseUrl(url).requestFactory(factory).build();
    }

    private Policy policy(){return policies.findById(1).orElseGet(Policy::new);}
    private View snapshot(Policy p){
        List<Integer> disabled=new ArrayList<>();
        for(int i=0;i<3;i++)if(p.disabled(i))disabled.add(i);
        var agents=registry.findAllByOrderByNumberIdAsc().stream().map(Passport::summary).toList();
        for(var a:agents)if(a.revoked())disabled.add(a.actor());
        return new View(p.level,disabled,events.findTop4000ByOrderByAtDesc(),agents);
    }

    private static final String STORE="ByteCart";
    @Value("${BYTECART_PAIR:}") private String pair;
    @GetMapping("/api/bytecart")
    @Transactional(readOnly=true)
    public Map<String,Object> store(){
        var totals=new HashMap<String,Long>();
        for(var row:events.grouped(STORE))totals.put(row.getResult(),row.getQty());
        var recent=events.findTop5BySourceAndActorOrderByAtDesc(STORE,0);
        long now=System.currentTimeMillis();
        return Map.of("paired",!pair.isEmpty(),"revoked",policy().disabled(0),
            "recent",recent,"totals",totals,"now",now,
            "active",!pair.isEmpty()&&!recent.isEmpty()&&recent.get(0).at>now-900000L);
    }

    @GetMapping("/api/console")
    View read(){return snapshot(policy());}

    @PostMapping("/api/console")
    @Transactional
    public View change(@RequestBody Input input) {
        if(input.type==null || input.actor<0 || input.operation<0 || input.operation>4 ||
           (input.operation==3&&(input.amount<1||input.amount>10000000)) ||
           input.level<0 || input.level>100 || input.rate<0 || input.rate>10000 ||
           input.repeats<0 || input.repeats>input.rate)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var p=policy();
        switch(input.type){
            case "policy" -> { p.level=input.level; policies.save(p); }
            case "toggle" -> {
                if(input.actor==3)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                if(input.actor>=4){
                    if(input.revoked==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                    locked(input.actor).revoked=input.revoked;
                }else{
                    p.disabledMask ^= 1<<input.actor;
                    policies.save(p);
                }
            }
            case "run" -> evaluate(input,p,"Operator simulation",input.actor>=4?locked(input.actor):null,false);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return snapshot(p);
    }

    private Decision evaluate(Input i,Policy p,String source,Passport pass,boolean live) {
        Decision d=new Decision();
        d.actor=i.actor; d.operation=i.operation; d.rate=i.rate; d.repeats=i.repeats;
        d.at=System.currentTimeMillis(); d.level=p.level; d.source=source;
        d.risk=Math.min(100,(int)Math.round(i.rate*.4+i.repeats*1.6));
        if(i.operation==3)d.amount=i.amount;
        if(pass!=null){
            String denied=pass.denial(i.operation,i.amount);
            if(denied!=null)return save(d,"Blocked",denied);
        }
        if(pass==null&&p.disabled(i.actor))return save(d,"Blocked","Access for this agent has been revoked.");
        if(pass==null&&((i.actor==0 && i.operation!=0&&i.operation!=4)||(i.actor!=3 && i.operation==2)||i.operation==3))
            return save(d,"Blocked","The identity has no permission for this operation.");
        if(d.risk>=85)return save(d,"Limited","The activity burst requires a cooldown.");
        boolean unusual;
        try {
            Analysis result=model.post().uri("/analyze").body(Map.of("rate",i.rate,"repeats",i.repeats))
                .retrieve().body(Analysis.class);
            unusual=Objects.requireNonNull(result).unusual();
        } catch(RuntimeException failure){
            return save(d,"Review","Anomaly analysis unavailable. Request held for review.");
        }
        if(unusual)d.risk=Math.min(100,d.risk+10);
        if(i.operation==3)return save(d,"Review","Purchase requires owner approval. No transaction executed.");
        if(i.operation==2)return save(d,"Review","Settings changes require owner approval.");
        if(d.risk>=80-p.level*.6)return save(d,"Review",unusual?
            "Unusual activity and request volume reached the review threshold.":"The review threshold was reached.");
        if(pass!=null){
            String denied=pass.denial(i.operation,i.amount);
            if(denied!=null)return save(d,"Blocked",denied);
            if(live)pass.used++;
        }
        return save(d,"Allowed","The action is within scope and below the review threshold.");
    }
    private Decision save(Decision d,String outcome,String reason){
        d.outcome=outcome;d.reason=reason;
        return events.save(d);
    }

    @GetMapping({"/sample/catalog","/sample/export","/sample/compare","/sample/purchase-preview"})
    @Transactional
    public ResponseEntity<?> sample(jakarta.servlet.http.HttpServletRequest request,java.security.Principal principal,
                                    @RequestParam(defaultValue="0") int amount){
        int operation=switch(request.getRequestURI()){
            case "/sample/catalog" -> 0;
            case "/sample/export" -> 1;
            case "/sample/compare" -> 4;
            case "/sample/purchase-preview" -> 3;
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        };
        if(operation==3&&(amount<1||amount>10000000))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String login=principal.getName();
        boolean store="bytecart-atlas".equals(login);
        if(store)login="atlas"; // Same permissions, revocation, model and rate bucket as Atlas.
        Passport pass=login.equals("atlas")?null:registry.lockLogin(login).orElseThrow(
            ()->new ResponseStatusException(HttpStatus.FORBIDDEN));
        int actor=pass==null?0:pass.actor();
        String key="aithon:"+login+":"+System.currentTimeMillis()/60000;
        int rate;
        try{
            var counter=counters.opsForValue();
            rate=(int)Math.min(1000000L,Objects.requireNonNull(counter.increment(key)));
            if(rate==1)counters.expire(key,Duration.ofMinutes(2));
        }catch(RuntimeException failure){
            return ResponseEntity.status(503).body(Map.of("message","Counter unavailable. Access held."));
        }
        Decision d=evaluate(new Input("live",actor,operation,rate,Math.max(0,rate-1),0,amount,null),policy(),store?STORE:"Protected sample API",pass,true);
        if("Allowed".equals(d.outcome))return ResponseEntity.ok(Map.of("receipt",d.id,operation==1?"export":operation==4?"comparison":"catalog",List.of("Edge Gateway","Hardware Key")));
        int status=switch(d.outcome){case "Limited"->429;case "Review"->202;default->403;};
        return ResponseEntity.status(status).body(Map.of("receipt",d.id,"outcome",d.outcome));
    }
}
