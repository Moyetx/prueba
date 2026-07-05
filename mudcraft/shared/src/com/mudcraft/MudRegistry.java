package com.mudcraft;

import java.util.function.Supplier;

import com.mudcraft.entity.MudBallEntity;

import net.minecraft.core.Holder;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.TagKey;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;

/**
 * Punto de encuentro entre el código común y el registro específico de cada
 * loader (Forge / NeoForge). Cada loader asigna estos suppliers al construirse.
 */
public final class MudRegistry {
    public static final String MOD_ID = "mudcraft";

    public static Supplier<Block> MUDDY_DIRT;
    public static Supplier<Block> WET_MUD;
    public static Supplier<Block> DRIED_MUD;
    public static Supplier<Block> ADOBE_BRICKS;
    public static Supplier<Block> MUD_SPLAT;

    public static Supplier<Item> MUD_BALL;
    public static Supplier<Item> ADOBE_BRICK;

    public static Supplier<EntityType<MudBallEntity>> MUD_BALL_ENTITY;
    public static Supplier<MobEffect> MUDDY_EFFECT;

    /** Bloques que pueden convertirse en lodo bajo la lluvia (ampliable por datapacks/mods). */
    public static final TagKey<Block> MUDDIES =
            TagKey.create(Registries.BLOCK, id("muddies"));

    public static ResourceLocation id(String path) {
        return ResourceLocation.fromNamespaceAndPath(MOD_ID, path);
    }

    public static Holder<MobEffect> muddyHolder() {
        return BuiltInRegistries.MOB_EFFECT.wrapAsHolder(MUDDY_EFFECT.get());
    }

    private MudRegistry() {}
}
