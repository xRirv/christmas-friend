package com.apnbf5.christmasfriend.draw;

/** A malformed event. Retrying cannot help, so it goes straight to the dead-letter topic. */
public class InvalidEventException extends RuntimeException {
    public InvalidEventException(String message) {
        super(message);
    }
}
