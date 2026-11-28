package app.phumreader.series.domain.overlay;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * The text drawn over one panel.
 *
 * @param gapAfter space below the panel in px of an 800 px wide strip (scroll mode only)
 * @param bubbles speech, thought, shout, memory and narration bubbles
 * @param env text that belongs to the scene (handwriting, signs, screens)
 * @param sfx sound effects
 */
public record PanelOverlay(
        @NotNull @DecimalMin("0") @DecimalMax("400") Double gapAfter,
        @NotNull @Size(max = 40) List<@NotNull @Valid Bubble> bubbles,
        @NotNull @Size(max = 20) List<@NotNull @Valid EnvText> env,
        @NotNull @Size(max = 20) List<@NotNull @Valid Sfx> sfx) {}
