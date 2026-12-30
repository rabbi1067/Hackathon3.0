package bd.shrutisathi.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI shrutiSathiOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("ShrutiSathi API (শ্রুতিসাথী)")
                        .version("1.0.0")
                        .description("Policy-aware accessible examination support & scribe coordination API. "
                                + "Domain B — UN SDG 10, Target 10.2. Synthetic demo data only.")
                        .contact(new Contact().name("ShrutiSathi Engineering Team"))
                        .license(new License().name("MIT (Hackathon Original Work)")));
    }
}
