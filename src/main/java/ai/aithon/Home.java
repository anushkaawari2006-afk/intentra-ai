package ai.aithon;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class Home {
    @GetMapping(value={"/","/index.html"}, produces="text/html;charset=UTF-8")
    String home() throws IOException {
        var page=new ClassPathResource("static/index.html").getContentAsString(StandardCharsets.UTF_8);
        return page.replace("<head>", "<head><meta name=\"runtime\" content=\"spring\">");
    }
}
