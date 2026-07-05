package com.mudcraft.mixin.client;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import com.mudcraft.MudRegistry;
import com.mudcraft.client.MuddyRenderState;

import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.client.renderer.entity.state.PlayerRenderState;

@Mixin(PlayerRenderer.class)
public abstract class PlayerRendererMixin {

    @Inject(method = "extractRenderState(Lnet/minecraft/client/player/AbstractClientPlayer;Lnet/minecraft/client/renderer/entity/state/PlayerRenderState;F)V",
            at = @At("TAIL"))
    private void mudcraft$captureMuddy(AbstractClientPlayer player, PlayerRenderState state, float partialTick, CallbackInfo ci) {
        ((MuddyRenderState) (Object) state).mudcraft$setMuddy(
                MudRegistry.MUDDY_EFFECT != null && player.hasEffect(MudRegistry.muddyHolder()));
    }
}
