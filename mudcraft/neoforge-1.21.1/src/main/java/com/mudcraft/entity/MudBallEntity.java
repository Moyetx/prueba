package com.mudcraft.entity;

import com.mudcraft.MudRegistry;
import com.mudcraft.block.MudSplatBlock;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ItemParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.projectile.ThrowableItemProjectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;

/**
 * Bola de lodo lanzable. Al golpear un bloque queda pegada como salpicadura
 * (recuperable rompiéndola); al golpear una entidad la enloda brevemente y
 * la bola cae al suelo para poder recogerla.
 */
public class MudBallEntity extends ThrowableItemProjectile {

    public MudBallEntity(EntityType<? extends MudBallEntity> type, Level level) {
        super(type, level);
    }

    public MudBallEntity(Level level, LivingEntity owner, ItemStack stack) {
        super(MudRegistry.MUD_BALL_ENTITY.get(), owner, level);
        setItem(stack);
    }

    @Override
    protected Item getDefaultItem() {
        return MudRegistry.MUD_BALL.get();
    }

    @Override
    protected void onHitEntity(EntityHitResult result) {
        super.onHitEntity(result);
        if (!level().isClientSide && result.getEntity() instanceof LivingEntity living) {
            living.addEffect(new MobEffectInstance(MudRegistry.muddyHolder(), 100, 0, true, false, true));
        }
    }

    @Override
    protected void onHit(HitResult result) {
        super.onHit(result);
        if (level().isClientSide) {
            return;
        }
        boolean placed = false;
        if (result.getType() == HitResult.Type.BLOCK && result instanceof BlockHitResult blockHit) {
            Direction face = blockHit.getDirection();
            BlockPos placePos = blockHit.getBlockPos().relative(face);
            BlockState splat = MudRegistry.MUD_SPLAT.get().defaultBlockState()
                    .setValue(MudSplatBlock.FACING, face.getOpposite());
            if (level().getBlockState(placePos).canBeReplaced() && splat.canSurvive(level(), placePos)) {
                level().setBlockAndUpdate(placePos, splat);
                level().playSound(null, placePos, SoundEvents.MUD_PLACE, SoundSource.BLOCKS, 1.0F, 1.0F);
                placed = true;
            }
        }
        if (!placed) {
            // No se pudo pegar: la bola cae para poder recuperarla
            level().addFreshEntity(new ItemEntity(level(), getX(), getY(), getZ(),
                    new ItemStack(MudRegistry.MUD_BALL.get())));
        }
        level().broadcastEntityEvent(this, (byte) 3);
        discard();
    }

    @Override
    public void handleEntityEvent(byte id) {
        if (id == 3) {
            ItemParticleOption particle = new ItemParticleOption(ParticleTypes.ITEM, getItem());
            for (int i = 0; i < 8; i++) {
                level().addParticle(particle, getX(), getY(), getZ(),
                        (random.nextDouble() - 0.5) * 0.1, random.nextDouble() * 0.1, (random.nextDouble() - 0.5) * 0.1);
            }
        }
    }
}
