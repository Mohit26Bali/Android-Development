package com.splitmate.splitmate.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

// Put @StrongPassword on a field to require a strong password
@Documented
@Constraint(validatedBy = StrongPasswordValidator.class)
@Target({ElementType.FIELD, ElementType.RECORD_COMPONENT, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface StrongPassword {

    String message() default "Password needs at least 8 characters with an "
            + "uppercase letter, a lowercase letter, a number and a special character";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
