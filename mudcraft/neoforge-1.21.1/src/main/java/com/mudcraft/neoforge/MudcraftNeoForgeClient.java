package com.mudcraft.neoforge;

import com.mudcraft.MudRegistry;
import com.mudcraft.client.MudStainsLayer;

import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.client.resources.PlayerSkin;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.EntityRenderersEvent;

@EventBusSubscriber(modid = MudRegistry.MOD_ID, value = Dist.CLIENT)
public final class MudcraftNeoForgeClient {

    @SubscribeEvent
    static void registerRenderers(EntityRenderersEvent.RegisterRenderers event) {
        event.registerEntityRenderer(MudRegistry.MUD_BALL_ENTITY.get(), ThrownItemRenderer::new);
    }

    @SubscribeEvent
    static void addLayers(EntityRenderersEvent.AddLayers event) {
        for (PlayerSkin.Model skin : event.getSkins()) {
            if (event.getSkin(skin) instanceof PlayerRenderer renderer) {
                renderer.addLayer(new MudStainsLayer(renderer));
            }
        }
    }

    private MudcraftNeoForgeClient() {}
}
