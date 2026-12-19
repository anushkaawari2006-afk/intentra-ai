package ai.aithon;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.net.IDN;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.Duration;
import java.util.*;
import javax.naming.*;
import javax.naming.directory.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@Entity
@Table(name="connected_application")
class Website {
    @Id public String id;
    @Column(unique=true,nullable=false,length=230)
    public String domain;
    public String name, challenge, suffix, lastOutcome;
    public long registeredAt, verifiedAt, testedAt, seenAt, checks;
    public int strictness=50;
    public boolean allowExport;
    @JsonIgnore String digest;
}
interface Websites extends JpaRepository<Website,String>{
    List<Website> findAllByOrderByRegisteredAtDesc();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select w from Website w where w.id=?1")
    Optional<Website> locked(String id);
}
@Component
class TxtProof {
    // Query only a fixed TXT name through the system resolver. Never fetch submitted URLs.
    boolean matches(String domain,String expected){
        Hashtable<String,String> env=new Hashtable<>();
        env.put(Context.INITIAL_CONTEXT_FACTORY,"com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial","1800");
        env.put("com.sun.jndi.dns.timeout.retries","1");
        try{
            DirContext ctx=new InitialDirContext(env);
            try{
                Attribute txt=ctx.getAttributes("_intentra."+domain+".",new String[]{"TXT"}).get("TXT");
                if(txt!=null)for(int i=0;i<txt.size();i++){
                    String val=txt.get(i).toString();
                    if(val.equals(expected)||val.equals("\""+expected+"\""))return true;
                }
            }finally{ctx.close();}
        }catch(NamingException ignored){return false;}
        return false;
    }
}
@RestController
class ConnectedApps {
    private final Websites sites;
    private final TxtProof proof;
    private final StringRedisTemplate counters;
    private static final SecureRandom RNG=new SecureRandom();
    ConnectedApps(Websites sites,TxtProof proof,StringRedisTemplate counters){
        this.sites=sites;this.proof=proof;this.counters=counters;
    }
    record Edit(String command,String id,String name,String domain,Integer strictness,Boolean allowExport){}
    record Change(Website app,String key){}
    record Check(String appId,String operation,boolean test){}
    record Verdict(String appId,String operation,String outcome,String reason,int strictness,long at,boolean test){}
    private static String token(int size){
        byte[] b=new byte[size];RNG.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
    private static byte[] hash(String key){
        try{return MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    static String domain(String value){
        if(value==null||value.length()>230)throw bad();
        String d;
        try{d=IDN.toASCII(value.strip(),IDN.USE_STD3_ASCII_RULES).toLowerCase(Locale.ROOT);}
        catch(IllegalArgumentException ex){throw bad();}
        if(d.length()>230||!d.matches("([a-z0-9][a-z0-9-]{0,62}[.])+[a-z][a-z0-9-]{1,62}")
            ||d.matches(".*[.](local|internal|localhost|invalid|example|test|onion|arpa)"))throw bad();
        return d;
    }
    static ResponseStatusException bad(){return new ResponseStatusException(HttpStatus.BAD_REQUEST);}
    @GetMapping("/api/apps")
    List<Website> list(){return sites.findAllByOrderByRegisteredAtDesc();}

    @PostMapping("/api/apps")
    @Transactional
    public Change change(@RequestBody Edit e){
        if(e.command==null)throw bad();
        if(e.command.equals("register")){
            if(e.name==null||e.name.isBlank()||e.name.length()>48||e.name.chars().anyMatch(Character::isISOControl))throw bad();
            Website w=new Website();
            w.id=UUID.randomUUID().toString();w.name=e.name.strip();w.domain=domain(e.domain);
            w.challenge="intentra="+token(24);w.registeredAt=System.currentTimeMillis();
            try{return new Change(sites.saveAndFlush(w),null);}
            catch(org.springframework.dao.DataIntegrityViolationException duplicate){throw new ResponseStatusException(HttpStatus.CONFLICT);}
        }
        if(e.id==null)throw bad();
        Website w=sites.locked(e.id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        switch(e.command){
            case "verify" -> {
                if(!proof.matches(w.domain,w.challenge))throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY);
                w.verifiedAt=System.currentTimeMillis();
            }
            case "issue" -> {
                if(w.verifiedAt==0)throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                String key="ia_"+token(32);
                w.digest=HexFormat.of().formatHex(hash(key));w.suffix=key.substring(key.length()-6);
                w.testedAt=0;w.seenAt=0;w.lastOutcome=null;
                return new Change(w,key);
            }
            case "revoke" -> {w.digest=null;w.suffix=null;w.testedAt=0;w.seenAt=0;w.lastOutcome=null;}
            case "policy" -> {
                if(e.strictness==null||e.strictness<0||e.strictness>100||e.allowExport==null)throw bad();
                w.strictness=e.strictness;w.allowExport=e.allowExport;w.testedAt=0;
            }
            default -> throw bad();
        }
        return new Change(w,null);
    }
    @PostMapping(value="/api/v1/check",consumes="application/json")
    @Transactional
    public Verdict check(@RequestHeader("X-Intentra-Key") String key,@RequestBody Check input){
        if(input.appId==null||input.operation==null||!Set.of("catalog","compare","export").contains(input.operation))throw bad();
        var denied=new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Website w=sites.locked(input.appId).orElseThrow(()->denied);
        if(w.verifiedAt==0||w.digest==null||!MessageDigest.isEqual(hash(key),HexFormat.of().parseHex(w.digest)))throw denied;
        long now=System.currentTimeMillis();
        String bucket="intentra:web:"+w.id+":"+now/60000+(input.test?":test":"");
        long rate;
        try{
            rate=Objects.requireNonNull(counters.opsForValue().increment(bucket));
            if(rate==1)counters.expire(bucket,Duration.ofMinutes(2));
        }catch(RuntimeException unavailable){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);}
        String result="Allowed",reason="The operation is permitted within the application rate limit.";
        int limit=120-w.strictness;
        if(input.operation.equals("export")&&!w.allowExport){result="Blocked";reason="Record exports are disabled for this application.";}
        else if(rate>limit){result="Limited";reason="Application exceeded "+limit+" checks per minute.";}
        if(input.test)w.testedAt=now;
        else {w.seenAt=now;w.checks++;w.lastOutcome=result;}
        return new Verdict(w.id,input.operation,result,reason,w.strictness,now,input.test);
    }
}
