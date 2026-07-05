package com.mudcraft;

import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectCategory;

/**
 * Efecto "Enlodado": ralentiza el movimiento y reduce la fuerza de salto
 * mediante modificadores de atributo (se añaden al registrarlo). Mientras
 * está activo, el cliente dibuja manchas de barro sobre la skin.
 */
public class MuddyEffect extends MobEffect {
    public MuddyEffect() {
        super(MobEffectCategory.HARMFUL, 0x6B4423);
    }
}
