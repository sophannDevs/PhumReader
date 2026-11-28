package app.phumreader.series.domain.overlay;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * A bubble, centred on ({@code x}, {@code y}).
 *
 * @param type dialogue, thought, shout, memory or narration
 * @param x centre, % of the panel width
 * @param y centre, % of the panel height
 * @param w maximum width, % of the panel width
 * @param size font size in % of the panel width; null: the episode's bubbleSize
 * @param tail up or down; null: no tail
 * @param tailX where the tail sits, % of the bubble width; null: 50
 * @param shape the id of a shape in the episode's shapes; null: the plain round bubble
 */
public record Bubble(
        @NotNull @Pattern(regexp = "^(dialogue|thought|shout|memory|narration)$") String type,
        @NotNull @Size(max = 400) String text,
        @NotNull @DecimalMin("0") @DecimalMax("100") Double x,
        @NotNull @DecimalMin("0") @DecimalMax("100") Double y,
        @NotNull @DecimalMin("1") @DecimalMax("100") Double w,
        @Nullable @DecimalMin("0.5") @DecimalMax("20") Double size,
        @Nullable @Pattern(regexp = "^(up|down)$") String tail,
        @Nullable @DecimalMin("0") @DecimalMax("100") Double tailX,
        @Nullable @Size(min = 1, max = 40) String shape) {}
