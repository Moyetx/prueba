package com.mudcraft.forge;

import java.util.function.Supplier;

import com.mudcraft.MudRegistry;
import com.mudcraft.MudWeatherEngine;
import com.mudcraft.MudcraftConfig;
import com.mudcraft.MuddyEffect;
import com.mudcraft.block.DriedMudBlock;
import com.mudcraft.block.MudSplatBlock;
import com.mudcraft.block.MuddyDirtBlock;
import com.mudcraft.block.WetMudBlock;
import com.mudcraft.entity.MudBallEntity;
import com.mudcraft.item.MudBallItem;

import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.MapColor;
import net.minecraft.world.level.material.PushReaction;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;

@Mod(MudRegistry.MOD_ID)
public class MudcraftForge {
    public static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(Registries.BLOCK, MudRegistry.MOD_ID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(Registries.ITEM, MudRegistry.MOD_ID);
    public static final DeferredRegister<MobEffect> EFFECTS = DeferredRegister.create(Registries.MOB_EFFECT, MudRegistry.MOD_ID);
    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(Registries.ENTITY_TYPE, MudRegistry.MOD_ID);
    public static final DeferredRegister<CreativeModeTab> TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, MudRegistry.MOD_ID);

    public MudcraftForge() {
        MudcraftConfig.load();
        ModContent.init();

        IEventBus modBus = FMLJavaModLoadingContext.get().getModEventBus();
        BLOCKS.register(modBus);
        ITEMS.register(modBus);
        EFFECTS.register(modBus);
        ENTITIES.register(modBus);
        TABS.register(modBus);

        MinecraftForge.EVENT_BUS.register(this);
    }

    @SubscribeEvent
    public void onLevelTick(TickEvent.LevelTickEvent event) {
        if (event.phase == TickEvent.Phase.END && event.level instanceof ServerLevel serverLevel) {
            MudWeatherEngine.tick(serverLevel);
        }
    }

    /** Registro de contenido: idéntico en espíritu al de NeoForge (ver módulo neoforge). */
    public static final class ModContent {
        static void init() {
            MudRegistry.MUDDY_DIRT = registerBlock("muddy_dirt", MuddyDirtBlock::new,
                    BlockBehaviour.Properties.of().mapColor(MapColor.DIRT).strength(0.5F)
                            .sound(SoundType.ROOTED_DIRT).randomTicks());
            MudRegistry.WET_MUD = registerBlock("wet_mud", WetMudBlock::new,
                    BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_BROWN).strength(0.6F)
                            .sound(SoundType.MUD).speedFactor(0.4F).jumpFactor(0.5F).randomTicks());
            MudRegistry.DRIED_MUD = registerBlock("dried_mud", DriedMudBlock::new,
                    BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_BROWN).strength(1.0F)
                            .sound(SoundType.PACKED_MUD).randomTicks());
            MudRegistry.ADOBE_BRICKS = registerBlock("adobe_bricks", Block::new,
                    BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_BROWN).strength(1.5F, 3.0F)
                            .sound(SoundType.PACKED_MUD));
            MudRegistry.MUD_SPLAT = registerBlockNoItem("mud_splat", MudSplatBlock::new,
                    BlockBehaviour.Properties.of().mapColor(MapColor.COLOR_BROWN).instabreak()
                            .sound(SoundType.MUD).noOcclusion().noCollission().pushReaction(PushReaction.DESTROY));

            MudRegistry.MUD_BALL = registerItem("mud_ball", props -> new MudBallItem(props.stacksTo(16)));
            MudRegistry.ADOBE_BRICK = registerItem("adobe_brick", Item::new);

            MudRegistry.MUDDY_EFFECT = EFFECTS.register("muddy", () -> new MuddyEffect()
                    .addAttributeModifier(Attributes.MOVEMENT_SPEED, MudRegistry.id("effect.muddy_speed"),
                            -0.30D, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL)
                    .addAttributeModifier(Attributes.JUMP_STRENGTH, MudRegistry.id("effect.muddy_jump"),
                            -0.35D, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));

            MudRegistry.MUD_BALL_ENTITY = ENTITIES.register("mud_ball",
                    () -> EntityType.Builder.<MudBallEntity>of(MudBallEntity::new, MobCategory.MISC)
                            .sized(0.25F, 0.25F).clientTrackingRange(4).updateInterval(10)
                            .build(ResourceKey.create(Registries.ENTITY_TYPE, MudRegistry.id("mud_ball"))));

            TABS.register("main", () -> CreativeModeTab.builder()
                    .title(Component.translatable("itemGroup.mudcraft.main"))
                    .icon(() -> new ItemStack(MudRegistry.MUD_BALL.get()))
                    .displayItems((params, output) -> {
                        output.accept(MudRegistry.MUD_BALL.get());
                        output.accept(MudRegistry.ADOBE_BRICK.get());
                        output.accept(MudRegistry.WET_MUD.get());
                        output.accept(MudRegistry.DRIED_MUD.get());
                        output.accept(MudRegistry.ADOBE_BRICKS.get());
                        output.accept(MudRegistry.MUDDY_DIRT.get());
                    })
                    .build());
        }

        private static Supplier<Block> registerBlock(String name, java.util.function.Function<BlockBehaviour.Properties, Block> factory,
                                                     BlockBehaviour.Properties props) {
            Supplier<Block> block = registerBlockNoItem(name, factory, props);
            ITEMS.register(name, () -> new BlockItem(block.get(), new Item.Properties()
                    .setId(ResourceKey.create(Registries.ITEM, MudRegistry.id(name)))));
            return block;
        }

        private static Supplier<Block> registerBlockNoItem(String name, java.util.function.Function<BlockBehaviour.Properties, Block> factory,
                                                           BlockBehaviour.Properties props) {
            return BLOCKS.register(name, () -> factory.apply(
                    props.setId(ResourceKey.create(Registries.BLOCK, MudRegistry.id(name)))));
        }

        private static Supplier<Item> registerItem(String name, java.util.function.Function<Item.Properties, Item> factory) {
            return ITEMS.register(name, () -> factory.apply(new Item.Properties()
                    .setId(ResourceKey.create(Registries.ITEM, MudRegistry.id(name)))));
        }
    }
}
