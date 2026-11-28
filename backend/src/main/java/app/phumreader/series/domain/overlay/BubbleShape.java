package app.phumreader.series.domain.overlay;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * A hand-drawn bubble outline: two SVG paths in a {@code w} × {@code h} box. The paths may only
 * hold path commands and numbers, so nothing else can be injected into the SVG.
 *
 * @param id what bubbles refer to in {@code shape}
 * @param w view box width
 * @param h view box height
 * @param p the text area's padding inside the box in %: top, right, bottom, left
 * @param f the fill path (white)
 * @param i the ink path (the black outline)
 */
public record BubbleShape(
        @NotNull @Size(min = 1, max = 40) String id,
        @NotNull @DecimalMin(value = "0", inclusive = false) @DecimalMax("10000") Double w,
        @NotNull @DecimalMin(value = "0", inclusive = false) @DecimalMax("10000") Double h,
        @NotNull @Size(min = 4, max = 4)
                List<@NotNull @DecimalMin("0") @DecimalMax("100") Double> p,
        @NotNull @Pattern(regexp = PATH) String f,
        @NotNull @Pattern(regexp = PATH) String i) {

    /** SVG path data only: commands, digits, signs, dots, commas and spaces. */
    public static final String PATH = "^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\\s+-]{1,20000}$";
}
