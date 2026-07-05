package com.mudcraft;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

/**
 * Estado persistente por dimensión: cuánto lleva lloviendo y si estamos en
 * "fase de lodo" (lluvia > umbral, y hasta N minutos después de parar).
 */
public class MudRainSavedData extends SavedData {
    private static final String KEY = "mudcraft_rain";

    public static final SavedData.Factory<MudRainSavedData> FACTORY =
            new SavedData.Factory<>(MudRainSavedData::new, MudRainSavedData::load, null);

    private int rainTicks;
    private int postRainTicks;
    private boolean muddy;

    public static MudRainSavedData get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(FACTORY, KEY);
    }

    public boolean isMuddyPhase() {
        return muddy;
    }

    public void tick(ServerLevel level) {
        MudcraftConfig cfg = MudcraftConfig.get();
        if (level.isRaining()) {
            if (rainTicks < Integer.MAX_VALUE - 2) rainTicks++;
            postRainTicks = cfg.dryDelayTicks();
            if (!muddy && rainTicks >= cfg.rainTicksToMud()) {
                muddy = true;
            }
        } else {
            rainTicks = 0;
            if (muddy) {
                if (--postRainTicks <= 0) {
                    muddy = false;
                }
            }
        }
        setDirty();
    }

    public static MudRainSavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        MudRainSavedData data = new MudRainSavedData();
        data.rainTicks = tag.getInt("rainTicks");
        data.postRainTicks = tag.getInt("postRainTicks");
        data.muddy = tag.getBoolean("muddy");
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        tag.putInt("rainTicks", rainTicks);
        tag.putInt("postRainTicks", postRainTicks);
        tag.putBoolean("muddy", muddy);
        return tag;
    }
}
