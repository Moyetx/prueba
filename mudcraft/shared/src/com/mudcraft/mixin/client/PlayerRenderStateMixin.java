package com.mudcraft.mixin.client;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;

import com.mudcraft.client.MuddyRenderState;

import net.minecraft.client.renderer.entity.state.PlayerRenderState;

@Mixin(PlayerRenderState.class)
public class PlayerRenderStateMixin implements MuddyRenderState {
    @Unique
    private boolean mudcraft$muddy;

    @Override
    public boolean mudcraft$isMuddy() {
        return mudcraft$muddy;
    }

    @Override
    public void mudcraft$setMuddy(boolean muddy) {
        mudcraft$muddy = muddy;
    }
}
