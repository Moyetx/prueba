package com.mudcraft.block;

import com.mudcraft.MudRainSavedData;
import com.mudcraft.MudRegistry;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.IntegerProperty;

/**
 * Tierra manchada de lodo. WETNESS crece con la lluvia (0 = manchas pequeñas,
 * 2 = casi cubierta); al superar el máximo se convierte en lodo húmedo.
 * También contagia a la tierra vecina, formando zonas completas.
 * Al secar, retrocede hasta volver a ser tierra normal.
 */
public class MuddyDirtBlock extends Block {
    public static final IntegerProperty WETNESS = IntegerProperty.create("wetness", 0, 2);
    public static final int MAX_WETNESS = 2;

    public MuddyDirtBlock(Properties properties) {
        super(properties);
        registerDefaultState(getStateDefinition().any().setValue(WETNESS, 0));
    }

    @Override
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> builder) {
        builder.add(WETNESS);
    }

    @Override
    protected void randomTick(BlockState state, ServerLevel level, BlockPos pos, RandomSource random) {
        MudRainSavedData data = MudRainSavedData.get(level);
        int wetness = state.getValue(WETNESS);

        if (data.isMuddyPhase()) {
            if (!level.isRainingAt(pos.above())) {
                return;
            }
            if (wetness < MAX_WETNESS) {
                level.setBlockAndUpdate(pos, state.setValue(WETNESS, wetness + 1));
            } else {
                level.setBlockAndUpdate(pos, MudRegistry.WET_MUD.get().defaultBlockState());
            }
            // Contagio a un vecino: las manchas crecen hasta ser zonas enteras
            BlockPos neighbor = pos.relative(Direction.Plane.HORIZONTAL.getRandomDirection(random));
            BlockState neighborState = level.getBlockState(neighbor);
            if (neighborState.is(MudRegistry.MUDDIES) && level.isRainingAt(neighbor.above())) {
                level.setBlockAndUpdate(neighbor, defaultBlockState());
            }
        } else {
            // Secado gradual
            if (wetness > 0) {
                level.setBlockAndUpdate(pos, state.setValue(WETNESS, wetness - 1));
            } else {
                level.setBlockAndUpdate(pos, Blocks.DIRT.defaultBlockState());
            }
        }
    }
}
