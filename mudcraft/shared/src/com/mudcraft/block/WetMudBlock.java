package com.mudcraft.block;

import com.mudcraft.MudRainSavedData;
import com.mudcraft.MudRegistry;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Lodo húmedo. Ralentiza al pisarlo (speedFactor/jumpFactor de las
 * propiedades) y aplica el efecto "Enlodado" que persiste unos segundos
 * (dificulta caminar, correr y saltar, y mancha la skin).
 * Cuando termina la fase de lodo, se seca lentamente a lodo seco.
 */
public class WetMudBlock extends Block {

    public WetMudBlock(Properties properties) {
        super(properties);
    }

    @Override
    public void stepOn(Level level, BlockPos pos, BlockState state, Entity entity) {
        if (!level.isClientSide && entity instanceof LivingEntity living) {
            living.addEffect(new MobEffectInstance(MudRegistry.muddyHolder(), 60, 0, true, false, true));
        }
        super.stepOn(level, pos, state, entity);
    }

    @Override
    protected void randomTick(BlockState state, ServerLevel level, BlockPos pos, RandomSource random) {
        if (!MudRainSavedData.get(level).isMuddyPhase()) {
            level.setBlockAndUpdate(pos, MudRegistry.DRIED_MUD.get().defaultBlockState());
        }
    }
}
