package com.mudcraft;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;

/**
 * Lógica de mundo compartida: avanza el contador de lluvia y siembra manchas
 * de lodo alrededor de los jugadores mientras dura la fase de lodo.
 * Cada loader la invoca desde su evento de tick de mundo.
 */
public final class MudWeatherEngine {

    public static void tick(ServerLevel level) {
        MudRainSavedData data = MudRainSavedData.get(level);
        data.tick(level);

        if (!data.isMuddyPhase() || level.getGameTime() % 20L != 0L) {
            return;
        }

        MudcraftConfig cfg = MudcraftConfig.get();
        RandomSource random = level.random;
        int radius = Math.max(8, cfg.mudSpotRadius);

        for (ServerPlayer player : level.players()) {
            if (player.isSpectator()) continue;
            for (int i = 0; i < cfg.mudSpotAttemptsPerSecond; i++) {
                int dx = random.nextInt(radius * 2 + 1) - radius;
                int dz = random.nextInt(radius * 2 + 1) - radius;
                BlockPos surface = level.getHeightmapPos(Heightmap.Types.MOTION_BLOCKING,
                        player.blockPosition().offset(dx, 0, dz));
                BlockPos ground = surface.below();
                BlockState state = level.getBlockState(ground);
                if (state.is(MudRegistry.MUDDIES) && level.isRainingAt(surface)) {
                    level.setBlockAndUpdate(ground, MudRegistry.MUDDY_DIRT.get().defaultBlockState());
                }
            }
        }
    }

    private MudWeatherEngine() {}
}
