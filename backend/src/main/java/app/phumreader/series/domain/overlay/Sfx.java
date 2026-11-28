package app.phumreader.series.domain.overlay;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * A sound effect, centred on ({@code x}, {@code y}).
 *
 * @param x centre, % of the panel width
 * @param y centre, % of the panel height
 * @param size font size, % of the panel width
 * @param rot rotation in degrees
 * @param w maximum width, % of the panel width; null: no limit
 */
public record Sfx(
        @NotNull @Size(max = 400) String text,
        @NotNull @DecimalMin("0") @DecimalMax("100") Double x,
        @NotNull @DecimalMin("0") @DecimalMax("100") Double y,
        @NotNull @DecimalMin("0.5") @DecimalMax("20") Double size,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double rot,
        @Nullable @DecimalMin("1") @DecimalMax("100") Double w) {}
