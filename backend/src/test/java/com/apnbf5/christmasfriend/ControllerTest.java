package com.apnbf5.christmasfriend;

import com.apnbf5.christmasfriend.config.SecurityConfig;
import com.apnbf5.christmasfriend.security.CurrentUser;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.context.annotation.Import;

/** The real security rules and current-user lookup, for use with @WebMvcTest. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Import({SecurityConfig.class, CurrentUser.class})
public @interface ControllerTest {
}
