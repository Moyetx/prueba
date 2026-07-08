package com.mudcraft;

import java.nio.file.Files;
import java.nio.file.Path;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

/**
 * Configuración simple en config/mudcraft.json. Se crea con valores por
 * defecto la primera vez. Tiempos en minutos de juego (1 min = 1200 ticks).
 */
public class MudcraftConfig {
    public int rainMinutesToMud = 30;      // lluvia continua antes de que aparezca lodo
    public int dryMinutesAfterRain = 30;   // minutos tras la lluvia antes de secarse
    public int mudSpotAttemptsPerSecond = 10; // intentos de mancha nueva por jugador y segundo
    public int mudSpotRadius = 48;         // radio (bloques) alrededor de cada jugador

    private static MudcraftConfig instance = new MudcraftConfig();

    public static MudcraftConfig get() {
        return instance;
    }

    public int rainTicksToMud()  { return Math.max(1, rainMinutesToMud) * 1200; }
    public int dryDelayTicks()   { return Math.max(0, dryMinutesAfterRain) * 1200; }

    public static void load() {
        Gson gson = new GsonBuilder().setPrettyPrinting().create();
        Path path = Path.of("config", "mudcraft.json");
        try {
            if (Files.exists(path)) {
                instance = gson.fromJson(Files.readString(path), MudcraftConfig.class);
                if (instance == null) instance = new MudcraftConfig();
            } else {
                Files.createDirectories(path.getParent());
                Files.writeString(path, gson.toJson(instance));
            }
        } catch (Exception e) {
            instance = new MudcraftConfig();
        }
    }
}
