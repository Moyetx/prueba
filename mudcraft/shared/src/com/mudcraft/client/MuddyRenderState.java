package com.mudcraft.client;

/**
 * Interfaz "duck-typing" que el mixin añade a PlayerRenderState para
 * transportar el dato "este jugador está enlodado" hasta la capa de render.
 */
public interface MuddyRenderState {
    boolean mudcraft$isMuddy();

    void mudcraft$setMuddy(boolean muddy);
}
