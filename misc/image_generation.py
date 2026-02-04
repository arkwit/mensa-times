import matplotlib.pyplot as plt

plt.rcParams["font.family"] = "InputSans Nerd Font"


def save_string_as_png(string, fname, size_x, size_y):
    my_dpi = 200
    fig, ax = plt.subplots(
        figsize=(size_x / my_dpi, size_y / my_dpi), dpi=my_dpi
    )

    t = ax.annotate(string, (0, 0), ha="center", va="center", fontsize=40)
    bbox = t.get_window_extent().transformed(plt.gca().transData.inverted())

    ax.set_xlim(bbox.x0, bbox.x1)
    ax.set_ylim(bbox.y0, bbox.y1)

    ax.axis("off")

    fig.tight_layout()

    plt.subplots_adjust(left=0.05, right=0.95, top=0.95, bottom=0.05)

    fig.savefig(fname)


if __name__ == "__main__":

    save_string_as_png("", "src/assets/mensa-fallback.png", 200, 200)
