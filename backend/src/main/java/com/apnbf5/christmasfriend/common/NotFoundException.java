package com.apnbf5.christmasfriend.common;

/** Also used when the caller may not know the resource exists. */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
