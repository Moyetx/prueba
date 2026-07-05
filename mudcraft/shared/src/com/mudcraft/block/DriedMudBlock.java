package com.mudcraft.block;

import com.mudcraft.MudRainSavedData;
import com.mudcraft.MudRegistry;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

/**
 * Lodo seco: se extrae con pala y sirve para construir. Si vuelve a llover
 * lo suficiente (fase de lodo) y está expuesto, se rehidrata a lodo húmedo.
 */
public class DriedMudBlock extends Block {

    public DriedMudBlock(Properties properties) {
        super(properties);
    }

    @Override
    protected void randomTick(BlockState state, ServerLevel level, BlockPos pos, RandomSource random) {
        if (MudRainSavedData.get(level).isMuddyPhase() && level.isRainingAt(pos.above())) {
            level.setBlockAndUpdate(pos, MudRegistry.WET_MUD.get().defaultBlockState());
        }
    }
}
