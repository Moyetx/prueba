package com.mudcraft.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mudcraft.MudRegistry;

import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.entity.state.PlayerRenderState;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;

/**
 * Capa de render que pinta manchas de barro semitransparentes sobre la skin
 * del jugador mientras tiene el efecto "Enlodado".
 */
public class MudStainsLayer extends RenderLayer<PlayerRenderState, PlayerModel> {
    private static final ResourceLocation TEXTURE = MudRegistry.id("textures/entity/mud_stains.png");

    public MudStainsLayer(RenderLayerParent<PlayerRenderState, PlayerModel> parent) {
        super(parent);
    }

    @Override
    public void render(PoseStack poseStack, MultiBufferSource bufferSource, int packedLight,
                       PlayerRenderState state, float yRot, float xRot) {
        if (!(state instanceof MuddyRenderState muddy) || !muddy.mudcraft$isMuddy()) {
            return;
        }
        VertexConsumer buffer = bufferSource.getBuffer(RenderType.entityTranslucent(TEXTURE));
        getParentModel().renderToBuffer(poseStack, buffer, packedLight, OverlayTexture.NO_OVERLAY);
    }
}
