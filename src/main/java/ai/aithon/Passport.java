package ai.aithon;

import jakarta.persistence.*;
import java.security.SecureRandom;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

@Entity
@Table(name="agent_passport")
class Passport {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY)
    Integer numberId;
    @Column(unique=true,nullable=false,length=40,updatable=false)
    String agentId;
    @Column(unique=true,nullable=false,length=32)
    String name;
    @Column(nullable=false,length=32)
    String ownerAlias;
    @Column(nullable=false,length=80)
    String credentialHash;
    int orderCap, usageLimit, used;
    long expiresAt;
    boolean exportAllowed, revoked;

    // Actor slots 0–3 belong to the original identities. Never recycle a slot.
    int actor(){ return numberId+3; }
    record Summary(int actor,String id,String name,String owner,int cap,int limit,int used,
                   long expiry, List<Integer> ops, boolean revoked) {}
    Summary summary(){
        List<Integer> ops=new ArrayList<>(List.of(0,4));
        if(exportAllowed)ops.add(1);
        if(orderCap>0)ops.add(3);
        return new Summary(actor(),agentId,name,ownerAlias,orderCap,usageLimit,used,expiresAt,ops,revoked);
    }
    record Request(String name,String owner,int hours,int limit,int cap,boolean allowExport){}
    record Issued(Summary agent,String secret){}
    static Issued issue(Request request,Passports store){
        if(request==null||invalid(request.name)||invalid(request.owner)||request.hours<1||request.hours>720
            ||request.limit<1||request.limit>1000||request.cap<0||request.cap>10000000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        Passport p=new Passport();
        p.name=request.name.strip();
        if(List.of("atlas ai","nova assist","orion sync","member","operator","atlas").contains(p.name.toLowerCase(Locale.ROOT))
            ||store.existsByNameIgnoreCase(p.name))throw new ResponseStatusException(HttpStatus.CONFLICT);
        p.ownerAlias=request.owner.strip();
        p.agentId="AG-"+UUID.randomUUID();
        p.orderCap=request.cap;
        p.usageLimit=request.limit;
        p.expiresAt=System.currentTimeMillis()+request.hours*3600000L;
        p.exportAllowed=request.allowExport;
        byte[] bytes=new byte[32];
        new SecureRandom().nextBytes(bytes);
        String secret=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        p.credentialHash="{bcrypt}"+new BCryptPasswordEncoder().encode(secret);
        try{store.saveAndFlush(p);}
        catch(org.springframework.dao.DataIntegrityViolationException e){throw new ResponseStatusException(HttpStatus.CONFLICT);}
        return new Issued(p.summary(),secret);
    }
    private static boolean invalid(String s){
        return s==null||s.isBlank()||s.length()>32||s.chars().anyMatch(Character::isISOControl);
    }
    String denial(int operation,int amount){
        if(revoked)return "Access for this agent has been revoked.";
        if(System.currentTimeMillis()>=expiresAt)return "The permission passport has expired.";
        if(!summary().ops().contains(operation))return "The identity has no permission for this operation.";
        if(operation==3&&amount>orderCap)return "The purchase exceeds the per-order limit.";
        if(used>=usageLimit)return "The passport usage limit was reached.";
        return null;
    }
}

interface Passports extends JpaRepository<Passport,Integer>{
    boolean existsByNameIgnoreCase(String name);
    Optional<Passport> findByAgentId(String agentId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from Passport p where p.agentId = ?1")
    Optional<Passport> lockLogin(String id);
    List<Passport> findAllByOrderByNumberIdAsc();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from Passport p where p.numberId = ?1")
    Optional<Passport> lockNumber(int id);
}
