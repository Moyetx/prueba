# 🌧️ Mudcraft — mod para Minecraft Java 1.21.4 (Forge y NeoForge)

Cuando llueve durante **30 minutos** seguidos (configurable), la tierra expuesta
empieza a mancharse de café oscuro: primero manchas pequeñas (`Tierra enlodada`,
3 etapas) que crecen y se contagian a los bloques vecinos hasta formar **zonas
completas de lodo húmedo**.

## Mecánicas

- **Lodo húmedo**: al pisarlo te hundes en la ralentización — caminar, correr y
  saltar cuesta mucho más (efecto *Enlodado*: −30 % velocidad, −35 % salto), y tu
  **skin se mancha de barro** mientras dura el efecto.
- El lodo permanece mientras llueva y hasta **30 minutos después** de parar la
  lluvia; luego se seca gradualmente (el lodo completo se vuelve **lodo seco**,
  las manchas vuelven a ser tierra).
- **Pala**:
  - Sobre lodo húmedo → suelta **4 bolas de lodo**.
  - Sobre lodo seco → extraes el bloque de **lodo seco**.
- **Bolas de lodo**: se lanzan (como bolas de nieve), **quedan pegadas** en la
  superficie donde impactan (suelo, pared o techo) como salpicadura, y se
  **recuperan** rompiendo la salpicadura. Si golpean a un mob/jugador, lo enlodan
  unos segundos y la bola cae al suelo.
- **Construcción**: el lodo húmedo se craftea con 4 bolas (2×2) y puedes construir
  con él; con el tiempo se seca a lodo seco (¡como el adobe real!).
- **Horno**: lodo húmedo → lodo seco. Bola de lodo → **ladrillo de adobe**.
- **Arcilla**: bola de lodo + bola de arcilla → **2 bolas de arcilla**.
- Compatibilidad vanilla: lodo húmedo + trigo → **barro compactado** de vanilla.
- El lodo seco expuesto a otra tormenta larga se **rehidrata** a lodo húmedo.

## Configuración

`config/mudcraft.json` (se crea al primer arranque):

```json
{
  "rainMinutesToMud": 30,
  "dryMinutesAfterRain": 30,
  "mudSpotAttemptsPerSecond": 10,
  "mudSpotRadius": 48
}
```

## Instalación

1. Instala **NeoForge** o **Forge** para Minecraft **1.21.4**.
2. Copia el jar correspondiente en tu carpeta `mods`:
   - `mudcraft-neoforge-1.0.0+mc1.21.4.jar` → NeoForge
   - `mudcraft-forge-1.0.0+mc1.21.4.jar` → Forge
3. Los jars compilados están en `mudcraft/dist/` y en la sección *Releases* del repo.

## Compatibilidad con otros mods

- Todo se registra con `DeferredRegister` (sin tocar mecánicas vanilla).
- La conversión a lodo usa el tag `mudcraft:muddies` — otros mods/datapacks pueden
  añadir sus propios bloques de tierra.
- Los mixins de cliente son opcionales (`required: false`): si otro mod tocara el
  render del jugador, el juego sigue funcionando (solo se perderían las manchas
  visuales en la skin).

## Compilar desde el código

```bash
cd mudcraft/neoforge && gradle build   # jar NeoForge
cd mudcraft/forge   && gradle build    # jar Forge
```
