import PIL.Image
import plotly.graph_objects as go

def main():
    png_path = r'./imgs/map_nar.png'
    image = PIL.Image.open(png_path)
    # image.show()
    width, height = image.size
    max_steps = 80

    on_land_x = []
    on_land_y = []
    max_discr = max((int(width/max_steps), int(height/max_steps)))
    for x in range(0, width, max_discr):
        for y in range(0, height, max_discr):
            color = image.getpixel((x, y))
            if color[3] == 255:
                on_land_x.append(x)
                on_land_y.append(y)

    var = "["
    for (x, y) in zip(on_land_x, on_land_y):
        var += str([x, y]) + ", "
    var.rstrip().rstrip(",")
    var += "];"
    print(var)

    fig = go.Figure()
    # Add image
    img_width = width
    img_height = height

    fig.add_layout_image(
        x=0,
        sizex=img_width,
        y=0,
        sizey=img_height,
        xref="x",
        yref="y",
        opacity=1.0,
        layer="below",
        source=image
    )
    fig.update_xaxes(showgrid=False, range=(0, img_width))
    fig.update_yaxes(showgrid=False, scaleanchor='x', range=(img_height, 0))
    # Line shape added programatically
    fig.add_trace(go.Scatter(x=on_land_x, y=on_land_y, mode="markers"))
    # for x, y in on_land:
    #     fig.add_shape(
    #         type='circle', xref='x', yref='y',
    #         x0=x-width/2, x1=x+width/2, y0=y-width/2, y1=y+width/2, line_color='cyan'
    #     )

    fig.show()


if __name__ == '__main__':
    main()
