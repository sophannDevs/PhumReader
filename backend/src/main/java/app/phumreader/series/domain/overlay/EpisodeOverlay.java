package app.phumreader.series.domain.overlay;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * The text layer of a whole comic episode (V21-09).
 *
 * @param version format version, always 1
 * @param names character names; their spaces are shown as no-break spaces so a name never wraps
 * @param bubbleSize the default bubble font size in % of the panel width (the viewer's 3.4)
 * @param shapes the bubble outlines the bubbles use (each id once)
 * @param panels one entry per panel, in reading order; as many as the episode has panels
 */
public record EpisodeOverlay(
        @NotNull @Min(1) @Max(1) Integer version,
        @NotNull @Size(max = 50) List<@NotBlank @Size(max = 60) String> names,
        @NotNull @DecimalMin("1") @DecimalMax("10") Double bubbleSize,
        @NotNull @Size(max = 60) List<@NotNull @Valid BubbleShape> shapes,
        @NotNull @Size(max = 100) List<@NotNull @Valid PanelOverlay> panels) {}
