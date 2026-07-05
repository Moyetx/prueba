package com.mudcraft.forge;

import java.lang.reflect.Method;

import com.mudcraft.MudRegistry;
import com.mudcraft.client.MudStainsLayer;

import net.minecraft.client.renderer.entity.ThrownItemRenderer;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = MudRegistry.MOD_ID, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class MudcraftForgeClient {

    @SubscribeEvent
    public static void registerRenderers(EntityRenderersEvent.RegisterRenderers event) {
        event.registerEntityRenderer(MudRegistry.MUD_BALL_ENTITY.get(), ThrownItemRenderer::new);
    }

    /**
     * Añade la capa de manchas a los renderers de jugador. El accessor del
     * renderer de skins cambia de nombre entre versiones de la API de Forge
     * (getSkin / getPlayerSkin), así que se resuelve por reflexión.
     */
    @SubscribeEvent
    public static void addLayers(EntityRenderersEvent.AddLayers event) {
        Method accessor = null;
        for (Method method : event.getClass().getMethods()) {
            String name = method.getName();
            if ((name.equals("getSkin") || name.equals("getPlayerSkin") || name.equals("getRenderer"))
                    && method.getParameterCount() == 1) {
                accessor = method;
                break;
            }
        }
        if (accessor == null) {
            return; // API desconocida: el mod funciona igual, solo sin manchas en la skin
        }
        for (Object skin : event.getSkins()) {
            try {
                if (accessor.invoke(event, skin) instanceof PlayerRenderer renderer) {
                    renderer.addLayer(new MudStainsLayer(renderer));
                }
            } catch (ReflectiveOperationException | IllegalArgumentException ignored) {
                // skin no compatible con el accessor: continuar
            }
        }
    }

    private MudcraftForgeClient() {}
}
