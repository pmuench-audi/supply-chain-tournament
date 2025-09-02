const INVENTORY_WIDTH = 250;
const INVENTORY_HEIGHT = 90;
const INVENTORY_PADDING_VERTICAL = 150;
const INVENTORY_PADDING_LANDSCAPE = 20;
const INVENTORY_SPACING = 20;
const MAX_ICON_SIZE_VERTICAL = 230;
const MAX_ICON_SIZE_LANDSCAPE = 200;
const MAP_OFFSET_X = INVENTORY_WIDTH + 50;
const MAP_OFFSET_Y = INVENTORY_HEIGHT;
const VW_DOLLAR_SIGN = " 𝔸";

function getConnectorPoints(from, to) {
    const fromX = from.x() + from.width() / 2;
    const fromY = from.y() + from.height() / 2;
    const toX = to.x() + to.width() / 2;
    const toY = to.y() + to.height() / 2;
    const dx = toX - fromX;
    const dy = toY - fromY;
    let angle = Math.atan2(-dy, dx);

    // const radius = Math.max(from.width(), to.width(), from.height(), to.height()) / 2;
    const radius = Math.max(Math.sqrt(Math.pow(from.width(), 2) + Math.pow(from.height(), 2)),
        Math.sqrt(Math.pow(to.width(), 2) + Math.pow(to.height(), 2))) / 2 * 0.7

    const startX = fromX + -radius * Math.cos(angle + Math.PI);
    const startY = fromY + radius * Math.sin(angle + Math.PI);
    const endX = toX + -radius * Math.cos(angle);
    const endY = toY + radius * Math.sin(angle);
    const lenArrow = Math.sqrt(Math.pow(startX - endX, 2) + Math.pow(startY - endY, 2));
    const alpha = (Math.abs(startX - endX) / lenArrow) / 3
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    const normalX = ((startX > endX) ? -1 : 1) * (endY - startY);
    const normalY = ((startX > endX) ? 1 : -1) * (endX - startX)
    return [
        startX,
        startY,
        midX + alpha * lenArrow / 2000 * normalX,
        midY + alpha * lenArrow / 2000 * normalY,
        endX,
        endY,
    ];
}

const SCTEngine = class {

    constructor(container, width, height, drawUI = true, showArrowLabel = true, doTutorial = true) {
        this.width = 1024
        if (drawUI)
            this.height = 1366 //Math.max(height, 1000)
        else
            this.height = 1366
        console.log([width, height])
        this.transportCost = 1;
        this.imgScale = 1;
        this.totalCapacity = 0;
        this.drawUI = drawUI;
        this.showArrowLabel = showArrowLabel;
        this.doTutorial = doTutorial;

        this.factories = new Set();
        this.suppliers = new Set();
        this.arrows = {};
        this.arrowLabel = {};
        this.arrowLabelBg = {};
        this.inInventoryCB = function (position) {
            return false
        }
        this.stageScale = Math.min(height / this.height, width / this.width)
        console.log(this.stageScale)
        // this.height = this.stageScale * this.height
        // this.width = this.stageScale * this.width

        this.#setupStage(container, width, height);
        // this.stage.setAttrs({scaleX: 1/this.stageScale, scaleY: 1/this.stageScale})

        // this.stageScale = Math.min(height / this.height, width / this.width)
        // console.log(this.stageScale)
        this.stage.setAttrs({scaleX: this.stageScale, scaleY: this.stageScale})
        // this.stage.container().children[0].style.width = 1366
        // for (var i=0; i < this.stage.container().children[0].children.length; i++) {
        //     this.stage.container().children[0].children[i].style.width = 1366
        // }

        this.solutionDict = {}
    };

    showTutorial() {
        var tutorialLayer = new Konva.Layer();
        this.stage.add(tutorialLayer);

        var rect = new Konva.Rect({x: - 2*this.width, y: -2*this.height, width: 4*this.width, height: 4*this.height, fill: "black", offsetX: 0, offsetY: 0, opacity: 0.80, })
        var circle = new Konva.Circle({x: 0, y: 0, radius: 0, fill: "black", globalCompositeOperation: "destination-out",
                                            draggable: true})
        // var bg = new Konva.Rect({x: 0, y: 0, width: this.width, height:this.height, fill: "black", globalCompositeOperation: "xor"})
        var grp = new Konva.Group()

        circle.on("dragend", () => {console.log([circle.x(), circle.y()])})
        grp.add(rect)
        // grp.add(circle)
        // grp.cache()
        // grp.setAttrs({x: 500, y: 500})
        tutorialLayer.add(grp)

        const txtBoxWidth = 420
        const txtBoxHeight = 250
        const txtBoxPadding = 10
        const buttonRadius = 50
        const txtBoxX = 512 - txtBoxWidth / 2
        const txtBoxY = 683 - txtBoxHeight / 2

        var tutorialHeader = new Konva.Text({
            x: 0,y: txtBoxY - 80, text: "TUTORIAL",
            width: 1024, fill: "white", align: "center",
            fontSize: 50
        })
        tutorialLayer.add(tutorialHeader)

        const onEnd = () => {
            tutorialLayer.destroy()
            this.countDown.start()
        }

        const txtBox1 = new MessageBox({
            x: txtBoxX, y: txtBoxY, width: txtBoxWidth, height: txtBoxHeight,
            header:"YOUR JOB", content: `We need to add a module manufacturer to our Supply Chain Network.

Place one or more module manufacturers minimizing the total cost in${VW_DOLLAR_SIGN}(rtificial)-Dollars`,
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox2 = new MessageBox({
            x: 202 - 120 + 321, y: 808-141 + 90, width: 300, height: 200,
            header:"Suppliers", content: "The module manufacturer needs input products from our existing suppliers (black)",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox3 = new MessageBox({
            x: 202 - 120 + 321-80, y: 808-141 + 90, width: 300, height: 200,
            header:"Factories", content: "The module manufacturer sends produced goods to our factories (gray)",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox4 = new MessageBox({
            x: 202 - 120 + 321-80, y: 808-141 + 90, width: 300, height: 200,
            header:"Capacity", content: "The size of the icons indicate capacity/demand",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox5 = new MessageBox({
            x: 370, y: 950, width: 400, height: 200,
            header:"Location Pins", content: "Place module manufacturers by dragging location pins onto the map. \nYou can also remove them by putting them back here.",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox6 = new MessageBox({
            x: 250, y: 150, width: 400, height: 200,
            header:"Costs", content: "Costs occur from \n\ta) transport of goods\n\tb) operation cost depending on the size of the placed locations",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox7 = new MessageBox({
            x: 220, y: 150, width: 400, height: 180,
            header:"Capacity", content: "The outer circle shows you how much of the needed capacity in the network is covered",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        const txtBox8 = new MessageBox({
            x: 220, y: 150, width: 400, height: 180,
            header:"CountDown", content: "You have two minutes as soon as you start the game. Click ✓ to accept the solution.",
            backGroundColor: "white",
            labelFontSize: 36, contentFontSize: 22, buttonRadius: buttonRadius, innerPadding: txtBoxPadding, onSkip: onEnd
        })

        tutorialLayer.add(txtBox1)
        grp.add(circle);
        const animationDuration = 0.3;

        circle.setAttrs({x: 585, y: 1290, scaleX: 4 * 90 / 70, radius: 70})

        txtBox1.onNext = () => {

            // circle.setAttrs({x: 817, y: 856})
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 80, scaleX:1,x: 817, y: 856,
                onFinish: () => tutorialLayer.add(txtBox2)});
            tween.play();
            // tutorialLayer.add(txtBox2);
        }

        txtBox2.onNext = () => {

            // circle.setAttrs({radius: 80, x: 680, y: 725})
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 80, x: 680, y: 725,
                onFinish: () => tutorialLayer.add(txtBox3)});
            tween.play();
            // tutorialLayer.add(txtBox3);
        }

        txtBox3.onNext = () => {
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 80, x: 500, y: 660,
                onFinish: () => tutorialLayer.add(txtBox4)});
            tween.play();
            // tutorialLayer.add(txtBox4);
            // circle.setAttrs({radius: 80, x: 500, y: 660})
        }

        txtBox4.onNext = () => {
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 100, x: 300, y: 1297,
                onFinish: () => tutorialLayer.add(txtBox5)});
            tween.play();
            // tutorialLayer.add(txtBox5);
            // circle.setAttrs({radius: 100, x: 306, y: 1281})
        }

        txtBox5.onNext = () => {
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 110, x: 810, y: 276, scaleX: 1.5,
                onFinish: () => tutorialLayer.add(txtBox6)});
            tween.play();
            // tutorialLayer.add(txtBox5);
            // circle.setAttrs({radius: 100, x: 306, y: 1281})
        }

        txtBox6.onNext = () => {
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 200, x: 810, y: 253,scaleX: 1,
                onFinish: () => tutorialLayer.add(txtBox7)});
            tween.play();
            // tutorialLayer.add(txtBox5);
            // circle.setAttrs({radius: 100, x: 306, y: 1281})
        }

        txtBox7.onNext = () => {
            var tween = new Konva.Tween({ node: circle, duration: animationDuration, radius: 40, x: 818, y: 379, scaleX: 2.2,
                onFinish: () => tutorialLayer.add(txtBox8)});
            tween.play();
            // tutorialLayer.add(txtBox5);
            // circle.setAttrs({radius: 100, x: 306, y: 1281})
        }

        txtBox8.onNext = () => {
            tutorialLayer.destroy()
            this.countDown.start()
            // tutorialLayer.add(txtBox5);
            // circle.setAttrs({radius: 100, x: 306, y: 1281})
        }

    }

    async #setupSolver() {
        // importScripts("highs.js");
        this.highs = await Module();
    }

    get placedLocations() {
        let locations = new Set();
        var locationElements = this.draggablesLayer.getChildren();
        for (let n = 0; n < locationElements.length; n++) {
            var locationElement = locationElements[n];
            if (!locationElement.inInventory) {
                locations.add(locationElement)
            }
        }
        return locations;
    }

    #clearArrows() {
        for (var key in this.arrows) {
            this.arrows[key]?.destroy()
            this.arrowLabel[key]?.destroy()
            this.arrowLabelBg[key]?.destroy()

            this.arrows[key] = undefined
            this.arrowLabel[key] = undefined
            this.arrowLabelBg[key] = undefined
        }
    }v

    getArrow(from, to) {
        let key = [from.name(), to.name()];
        var arrow = this.arrows[key];
        var arrowLabel = this.arrowLabel[key];
        var arrowLabelBg = this.arrowLabelBg[key];
        if (arrow !== undefined) {
            return {arrow, arrowLabel, arrowLabelBg};
        } else {
            if (to.customType === "factory") {
                const fillColor = 'rgb(245,5,55)';
                arrow = new Konva.Arrow({
                    stroke: fillColor,
                    fill: fillColor,
                    strokeWidth: 1,
                    tension: 0.5,
                    // shadowColor: 'black',
                    // shadowBlur: 4,
                    // shadowOffset: {x: -3, y: 3},
                    // shadowOpacity: 0.5,
                    // shadowForStrokeEnabled: false
                });
                arrowLabel = new Konva.Text({
                    text: "",
                    fill: "white",
                    // stroke: null,
                    strokeWidth: .3,
                    align: "center",
                    verticalAlign: "middle",
                    fontSize: 19
                })
                arrowLabelBg = new Konva.Rect({
                    stroke: fillColor, fill: fillColor, shadowColor: 'black',
                    shadowBlur: 4,
                    shadowOffset: {x: -3, y: 3},
                    shadowOpacity: 0.5,
                    shadowForStrokeEnabled: false
                })
            } else {
                const fillColor = 'rgb(0,0,0)';
                arrow = new Konva.Arrow({
                    stroke: fillColor,
                    fill: fillColor,
                    strokeWidth: 1,
                    tension: 0.5,
                    // shadowColor: 'black',
                    // shadowBlur: 4,
                    // shadowOffset: {x: -3, y: 3},
                    // shadowOpacity: 0.5,
                    // shadowForStrokeEnabled: false
                });
                arrowLabel = new Konva.Text({
                    text: "",
                    fill: "white",
                    // stroke: "white",
                    strokeWidth: .3,
                    align: "center",
                    verticalAlign: "middle",
                    fontSize: 19
                })
                arrowLabelBg = new Konva.Rect({
                    stroke: fillColor, fill: fillColor, shadowColor: 'black',
                    shadowBlur: 4,
                    shadowOffset: {x: -3, y: 3},
                    shadowOpacity: 0.5,
                    shadowForStrokeEnabled: false
                })
            }
            this.networkLayer.add(arrow);
            this.networkLayer.add(arrowLabelBg)
            this.networkLayer.add(arrowLabel)
            this.arrows[key] = arrow;
            this.arrowLabel[key] = arrowLabel;
            this.arrowLabelBg[key] = arrowLabelBg;
            return {arrow, arrowLabel, arrowLabelBg};
        }

    }

    resize(width, height) {

    }

    #solutionHandler(solution) {
        this.#drawArrows(solution);
        this.#updateScore(solution["ObjectiveValue"]);
    }

    #drawArrows(solution) {
        const arrowSize = 5;
        this.placedLocations.forEach((l) => {
            this.suppliers.forEach((s) => {
                let varName = `Fin[${s.name()},${l.name()}]`;
                let inFlow = solution["Columns"][varName]["Primal"];
                const ret = this.getArrow(s, l);
                var line = ret.arrow;
                var label = ret.arrowLabel;
                var bg = ret.arrowLabelBg;
                if (inFlow > 0) {
                    const points = getConnectorPoints(s, l);
                    const fromX = s.x() + s.width() / 2;
                    const fromY = s.y() + s.height() / 2;
                    const toX = l.x() + l.width() / 2;
                    const toY = l.y() + l.height() / 2;
                    const dx = toX - fromX;
                    const dy = toY - fromY;
                    let angle = Math.atan2(-dy, dx) / Math.PI * -180 + ((fromX < toX) ? 0 : 180);
                    const dist = Math.sqrt(Math.pow(fromX - toX, 2) + Math.pow(fromY - toY, 2))
                    // line.points([points[0], points[1], points[4], points[5]])
                    line.points(points);
                    line.setAttrs({strokeWidth: arrowSize * inFlow / 100, fillEnabled: true})
                    if (this.showArrowLabel) {
                        label.setAttrs({
                            text: `${Math.round(inFlow * this.transportCost * dist)}${VW_DOLLAR_SIGN}`,
                            x: points[2],
                            y: points[3],
                            rotate: 0
                        })
                        bg.setAttrs({
                            x: points[2],
                            y: points[3],
                            width: label.width() * 1.4,
                            height: label.height() * 1.4,
                            offsetX: label.width() * 1.4 / 2,
                            offsetY: label.height() * 1.4 / 2,
                            rotation: angle
                        })
                        label.setAttrs({
                            offsetX: label.width() / 2,
                            offsetY: label.height() / 2,
                            rotation: angle
                        })
                    }
                    // this.networkLayer.add(line)
                    // this.networkLayer.add(label)
                    // this.networkLayer.add(bg)
                    line.visible(true);
                    label.visible(true);
                    bg.visible(true);
                } else {
                    // line.setAttrs({strokeWidth: 0, fillEnabled: false});
                    // label.text("")
                    // bg.setAttrs({width: 0, height: 0})
                    line.visible(false);
                    label.visible(false);
                    bg.visible(false);
                    // this.networkLayer.remove(line)
                    // this.networkLayer.remove(label)
                    // this.networkLayer.remove(bg)
                }
            })
            this.factories.forEach((f) => {
                let outFlow = solution["Columns"][`Fout[${l.name()},${f.name()}]`]["Primal"];
                const ret = this.getArrow(l, f);
                var line = ret.arrow;
                var label = ret.arrowLabel;
                var bg = ret.arrowLabelBg;
                if (outFlow > 0) {
                    const points = getConnectorPoints(l, f);
                    const fromX = l.x() + l.width() / 2;
                    const fromY = l.y() + l.height() / 2;
                    const toX = f.x() + f.width() / 2;
                    const toY = f.y() + f.height() / 2;
                    const dx = toX - fromX;
                    const dy = toY - fromY;
                    let angle = Math.atan2(-dy, dx) / Math.PI * -180 + ((fromX < toX) ? 0 : 180);
                    const dist = Math.sqrt(Math.pow(fromX - toX, 2) + Math.pow(fromY - toY, 2))
                    line.points(points);
                    // line.points([points[0], points[1], points[4], points[5]])
                    line.setAttrs({strokeWidth: arrowSize * outFlow / 100, fillEnabled: true})
                    if (this.showArrowLabel) {
                        label.setAttrs({
                            text: `${Math.round(outFlow * this.transportCost * dist)}${VW_DOLLAR_SIGN}`,
                            x: points[2],
                            y: points[3],
                            rotate: 0
                        })
                        bg.setAttrs({
                            x: points[2],
                            y: points[3],
                            width: label.width() * 1.4,
                            height: label.height() * 1.4,
                            offsetX: label.width() * 1.4 / 2,
                            offsetY: label.height() * 1.4 / 2,
                            rotation: angle
                        })
                        label.setAttrs({
                            offsetX: label.width() / 2,
                            offsetY: label.height() / 2,
                            rotation: angle
                        })
                    }
                    // this.networkLayer.add(line)
                    // this.networkLayer.add(label)
                    // this.networkLayer.add(bg)
                    line.visible(true);
                    label.visible(true);
                    bg.visible(true);
                    // label.text(`${Math.round(outFlow * this.transportCost * dist)}`)
                } else {
                    // line.setAttrs({strokeWidth: 0, fillEnabled: false});
                    // label.text("")
                    // bg.setAttrs({width: 0, height: 0})
                    line.visible(false);
                    label.visible(false);
                    bg.visible(false);
                    // this.networkLayer.remove(line)
                    // this.networkLayer.remove(label)
                    // this.networkLayer.remove(bg)
                }
            })
        });
    }

    addLocationManual(x, y, capacity, draggable) {
        let size;
        if (this.width > this.height)
            size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE_LANDSCAPE * this.imgScale;
        else
            size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE_VERTICAL * this.imgScale;
        let loc = new Location({
            x: this.#scaleToImg(x, "x"),
            y: this.#scaleToImg(y, "y"),
            size: size,
            img_url: this.jsonContent["warehouse_icon_path"],
            cost: 0,
            capacity: capacity,
            connectedTile: null,
            draggable: draggable
        })
        loc.inInventory = false;
        this.draggablesLayer.add(loc);
        this.totalCapacity += capacity;
        loc.grid_pos = [this.#scaleToImg(x, "x"), this.#scaleToImg(y, "y")]
        console.log("scaleToImg")
        console.log([x, "x"])
        console.log([x, this.imgScale, x * this.imgScale])
        console.log("scaleToImg")
        console.log([y, "y"])
        console.log([y, this.imgScale, y * this.imgScale])
        this.#computeRouting();
    }

    #updateScore(transportCost) {
        var openingCost = 0;
        this.placedLocations.forEach((l) => {
            openingCost += l.cost;
        })
        if (transportCost !== null) {
            this.totalScoreBar?.updateValue(Math.floor(transportCost) + openingCost)
            this.palcementCostBar?.updateValue(openingCost)
            this.transportCostBar?.updateValue(Math.floor(transportCost))
        } else {
            this.totalScoreBar?.updateValue(null)
            this.palcementCostBar?.updateValue(null)
            this.transportCostBar?.updateValue(null)
        }
    }

    #setupStage(container, width, height) {
        this.stage = new Konva.Stage({
            container: container,
            width: width,
            height: height,
        });

        this.draggablesLayer = new Konva.Layer();
        this.staticBackgroundLayer = new Konva.Layer();
        this.gridLayer = new Konva.Layer();
        this.inventoryLayer = this.staticBackgroundLayer;
        this.networkLayer = new Konva.Layer();

        this.staticBackgroundLayer.listening(false);
        this.inventoryLayer.listening(false);
        this.gridLayer.listening(false);

        this.stage.add(this.staticBackgroundLayer);
        this.stage.add(this.gridLayer);
        // this.stage .add(this.inventoryLayer);
        this.stage.add(this.networkLayer);
        this.stage.add(this.draggablesLayer);

        if (this.drawUI) {
            this.#placeInventory();

            Konva.Image.fromURL(
                "./imgs/Logo-SCT_02.png",
                (img) => {
                    img.setAttrs({
                        width: 116 * 1.5,
                        height: 50 * 1.5,
                        x: 30,
                        y: this.height - 90,
                        name: "logo"
                    });
                    img.cache();
                    this.inventoryLayer.add(img);
                })
        }

        // Konva.Image.fromURL(
        //         "./imgs/sdlogo.png",
        //         (img) => {
        //             img.setAttrs({
        //                 width: 872/5,
        //                 height: 866/5,
        //                 x: 80,
        //                 y: 35
        //             });
        //             img.cache();
        //             this.inventoryLayer.add(img);
        //         })

        let titleText = null;
        let missionText = null;
        let costText = null;
        // if (this.drawUI) {
            if (this.height < this.width) {
                const __ret = this.#drawBarsLandscapeMode(titleText, missionText, costText);
                titleText = __ret.titleText;
                missionText = __ret.missionText;
                costText = __ret.costText;

            } else {
                const __ret = this.#drawBarsVerticalMode(titleText, missionText);
                titleText = __ret.titleText;
                missionText = __ret.missionText;
            }
        // }

        const cfl = new CustomFontLoader("AudiType")
        cfl.whenFontIsLoaded(() => {
            titleText?.fontFamily('AudiType');
            titleText?.fill("white");
            missionText?.fontFamily("AudiType");
            missionText?.fill("white");
            costText?.fontFamily("AudiType");
            costText?.fill("white");
        })

        this.#updateScore(null)
    };

    #drawBarsLandscapeMode(titleText, missionText, costText) {
        titleText = new Konva.Text({
            x: 40,
            y: 100,
            fontSize: 20,
            text: "SUPPLY CHAIN\nTOURNAMENT",
            align: "center",
            fill: null
        })
        this.inventoryLayer.add(titleText);

        let splitter1 = new Konva.Line({
            points: [20, 150, INVENTORY_WIDTH - 20, 150],
            fill: "white",
            stroke: "white"
        })
        this.inventoryLayer.add(splitter1);

        missionText = new Konva.Text({
            x: 20,
            y: 160,
            width: INVENTORY_WIDTH - 2 * 20,
            align: "center",
            fontSize: 12,
            fill: null,
            text: "Your mission:\nSet 100% capacity"
        })
        this.inventoryLayer.add(missionText);

        this.capCompletionBar = new CompletionBar({
            x: 20,
            y: 200,
            width: INVENTORY_WIDTH - 40,
            height: 40,
            barColor: "green",
            outlineColor: "grey",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "Capacity",
            labelFontSize: 15
        })
        this.inventoryLayer.add(this.capCompletionBar)

        let splitter2 = new Konva.Line({
            points: [20, 250, INVENTORY_WIDTH - 20, 250],
            fill: "white",
            stroke: "white"
        })
        this.inventoryLayer.add(splitter2);

        costText = new Konva.Text({
            x: 20,
            y: 270,
            width: INVENTORY_WIDTH - 2 * 20,
            align: "center",
            fontSize: 12,
            fill: null,
            text: "GOAL: Minimize Costs"
        })
        this.inventoryLayer.add(costText);

        this.totalScoreBar = new CompletionBar({
            x: 20,
            y: 300,
            width: INVENTORY_WIDTH - 40,
            height: 40,
            barColor: "white",
            outlineColor: "grey",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "Total Cost",
            capacity: 30000,
            labelFontSize: 15,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        this.inventoryLayer.add(this.totalScoreBar);

        this.transportCostBar = new CompletionBar({
            x: 40,
            y: 360,
            width: INVENTORY_WIDTH - 60,
            height: 40,
            barColor: "white",
            outlineColor: "grey",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "Transport Cost",
            capacity: 30000,
            labelFontSize: 15,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        this.inventoryLayer.add(this.transportCostBar);

        this.palcementCostBar = new CompletionBar({
            x: 40,
            y: 410,
            width: INVENTORY_WIDTH - 60,
            height: 40,
            barColor: "white",
            outlineColor: "grey",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "Operations Cost",
            capacity: 30000,
            labelFontSize: 15,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        this.inventoryLayer.add(this.palcementCostBar);

        this.countDown = new CountDown({
            x: 20, y: 900,
            width: INVENTORY_WIDTH - 40, height: 40,
            maxSeconds: 120,
            onEndCB: () => {
                console.log(`Ended with solution ${this.totalScoreBar.value}`)
            },
            onAbortCB: () => {
                window.open("./index.html", "_self")
            },
            onAcceptCB: () => {
                let sol = ""
                this.placedLocations.forEach((l) => {
                    sol += `${Math.round(this.#scaleFromImg(l.grid_pos[0], "x"))},`
                    sol += `${Math.round(this.#scaleFromImg(l.grid_pos[1], "y"))},`
                    sol += `${l.capacity};`
                })
                window.open(`./result.html?result=${this.totalScoreBar.value}&transportCost=${this.transportCostBar.value}&placementCost=${this.palcementCostBar.value}&sol=${sol}`, "_self")
                // open(`result.html?result=${this.totalScoreBar.value}`);
            }
        })
        this.networkLayer.add(this.countDown)
        this.countDown?.start()
        return {titleText, missionText, costText};
    }

    #drawBarsVerticalMode(titleText, missionText) {
        // titleText = new Konva.Text({
        //     x: 240,
        //     y: 25,
        //     fontSize: 30,
        //     text: "SUPPLY CHAIN TOURNAMENT",
        //     align: "left",
        //     fill: null
        // })
        // this.inventoryLayer.add(titleText);
        //
        // let splitter1 = new Konva.Line({
        //     points: [220, 15, 220, INVENTORY_HEIGHT - 15],
        //     fill: "white",
        //     stroke: "white"
        // })
        // this.inventoryLayer.add(splitter1);

        // let bgImgBox = new Konva.Rect({
        //     x: 0,
        //     y: INVENTORY_HEIGHT,
        //     width: INVENTORY_WIDTH,
        //     height: 180,
        //     fill: 'black',
        //     stroke: 'grey',
        //     strokeWidth: 1,
        //     opacity: .6
        // });
        // this.inventoryLayer.add(bgImgBox)
        // bgImgBox.moveToBottom();

        // let bgImgBox2 = new Konva.Rect({
        //     x: this.width - INVENTORY_WIDTH + 20,
        //     y: INVENTORY_HEIGHT,
        //     width: INVENTORY_WIDTH - 20,
        //     height: 180,
        //     fill: 'black',
        //     stroke: 'grey',
        //     strokeWidth: 1,
        //     opacity: .6
        // });
        // this.inventoryLayer.add(bgImgBox2)
        // bgImgBox2.moveToBottom();

        missionText = new Konva.Text({
            x: 20,
            y: 100,
            width: INVENTORY_WIDTH - 2 * 20,
            align: "center",
            fontSize: 12,
            fill: null,
            text: "" //"Your mission:\nSet 100% capacity"
        })
        this.inventoryLayer.add(missionText);

        let circleGroup = new Konva.Group();
        this.capCompletionBar = new CompletionBar({
            x: this.width - 320,
            y: 140,
            width: 300,
            height: 40,
            barColor: "green",
            outlineColor: "grey",
            orientation: "circular",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "CAPACITY",
            labelFontSize: 13,
            formattingCB: (val) => {
                return `${val}%`
            }
        })
        // this.inventoryLayer.add(this.capCompletionBar)
        this.countDown = new CountDown({
            x: this.width - 230, y: 400,
            width: INVENTORY_WIDTH - 120, height: 30,
            maxSeconds: 120,
            onEndCB: () => {
                console.log(`Ended with solution ${this.totalScoreBar.value}`)
            },
            onAbortCB: () => {
                if (confirm("Are you sure you want to exit the game?")) {
                  window.open("index.html", "_self")
                }

            },
            onAcceptCB: () => {
                let sol = ""
                this.placedLocations.forEach((l) => {
                    sol += `${Math.round(this.#scaleFromImg(l.grid_pos[0], "x"))},`
                    sol += `${Math.round(this.#scaleFromImg(l.grid_pos[1], "y"))},`
                    // sol += `${Math.round(l.grid_pos[0] / this.stageScale)},`
                    // sol += `${Math.round(l.grid_pos[1] / this.stageScale)},`
                    sol += `${l.capacity};`
                })
                window.open(`result.html?result=${this.totalScoreBar.value}&transportCost=${this.transportCostBar.value}&placementCost=${this.palcementCostBar.value}&sol=${sol}`, "_self")
                // open(`result.html?result=${this.totalScoreBar.value}&sol=${sol}`);
            }
        })
        // this.networkLayer.add(this.countDown)

        this.totalScoreBar = new CompletionBar({
            x: this.capCompletionBar.containerX + 65,
            y: this.capCompletionBar.containerY + 83,
            width: INVENTORY_WIDTH - 80,
            height: 50,
            barColor: "white",
            fontColor: "black",
            barHeight: 25,
            outlineColor: null,
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "rgb(87, 87, 87)",
            label: "TOTAL COST",
            capacity: 14850,
            labelFontSize: 14,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        // this.inventoryLayer.add(this.totalScoreBar);

        this.detailedBarContainerBg = new Konva.Rect({
            x: this.totalScoreBar.containerX,
            y: this.totalScoreBar.containerY + 60,
            width: this.totalScoreBar.containerWidth,
            height: 108,
            stroke: "black",
            strokeWidth: 1,
            fill: "rgb(218, 218, 218)"
        })
        this.detailedBarContainerBg2 = new Konva.Rect({
            x: this.detailedBarContainerBg.x(),
            y: this.detailedBarContainerBg.y() + this.detailedBarContainerBg.height() * 1 / 8,
            width: this.detailedBarContainerBg.width(),
            height: this.detailedBarContainerBg.height() * 6 / 8,
            stroke: "rgb(218, 218, 218)",
            strokeWidth: 1,
            // fill: "rgb(218, 218, 218)"
        })
        this.detailedBarContainerArrow = new Konva.RegularPolygon({
            x: this.totalScoreBar.containerX + this.totalScoreBar.containerWidth / 2,
            y: this.totalScoreBar.containerY + 60 - 2.5,
            sides: 3,
            fill: "black",
            radius: 5
        })

        this.transportCostBar = new CompletionBar({
            x: this.totalScoreBar.containerX + 5,
            y: this.totalScoreBar.containerY + 60,
            width: INVENTORY_WIDTH - 100,
            height: 50,
            barHeight: 25,
            barColor: "white",
            outlineColor: null,
            fontColor: "black",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "rgb(87, 87, 87)",
            label: "TRANSPORT COST",
            capacity: 14850 - 1600,
            labelFontSize: 14,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })


        this.palcementCostBar = new CompletionBar({
            x: this.totalScoreBar.containerX + 5,
            y: this.transportCostBar.containerY + 50,
            width: INVENTORY_WIDTH - 100,
            height: 50,
            barHeight: 25,
            barColor: "white",
            fontColor: "black",
            outlineColor: null,
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "rgb(87, 87, 87)",
            label: "OPERATIONS COST",
            capacity: 1600,
            labelFontSize: 14,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })


        circleGroup.add(this.capCompletionBar)
        if (this.drawUI)
            circleGroup.add(this.countDown)
        circleGroup.add(this.totalScoreBar)
        circleGroup.add(this.detailedBarContainerBg);
        circleGroup.add(this.detailedBarContainerBg2);
        circleGroup.add(this.detailedBarContainerArrow);
        circleGroup.add(this.transportCostBar);
        circleGroup.add(this.palcementCostBar);
        circleGroup.setAttrs({scaleX: 1.3, scaleY: 1.3, x: -300, y: -160})
        this.networkLayer.add(circleGroup);

        return {titleText, missionText};
    }

    #placeInventory() {
        if (this.height > this.width) {
            var rect = new Konva.Rect({
                x: 0,
                y: this.height - INVENTORY_HEIGHT,
                width: this.width,
                height: INVENTORY_HEIGHT,
                fill: 'black',
                stroke: 'grey',
                strokeWidth: 2,
                opacity: 0.5
            });
            this.staticBackgroundLayer.add(rect);
            this.inInventoryCB = function (position) {
                return position[1] <= INVENTORY_HEIGHT * this.stageScale
            }
        } else {
            var rect = new Konva.Rect({
                x: 0,
                width: INVENTORY_WIDTH,
                height: this.height,
                fill: 'black',
                stroke: 'grey',
                strokeWidth: 2
            });
            this.staticBackgroundLayer.add(rect);
            this.inInventoryCB = function (position) {
                return position[0] <= INVENTORY_WIDTH
            }
        }
    }

    toggleGrid = function () {
        let sct = this;
        return function () {
            var shapes = sct.gridLayer.getChildren();

            // flip show property
            for (var n = 0; n < shapes.length; n++) {
                var shape = shapes[n];
                var f = shape.fill();
                shape.fill(f == 'red' ? null : 'red');
            }
        }
    }

    #updateTotalCapacity = function () {
        var locationElements = this.draggablesLayer.getChildren();
        this.totalCapacity = 0;
        for (var n = 0; n < locationElements.length; n++) {
            var locationElement = locationElements[n];
            if (!locationElement.inInventory) {
                this.totalCapacity += locationElement.capacity;
            }
        }

        for (var n = locationElements.length - 1; n >= 0; n--) {
            var locationElement = locationElements[n];
            if (locationElement.inInventory && (locationElement.capacity + this.totalCapacity > 100)) {
                locationElement.disable()
                locationElement.connectedTile?.disable()
            } else {
                locationElement.enable()
                locationElement.connectedTile?.enable()
            }
        }
        // let d = {};
        // for (var n = 0; n < locationElements.length; n++) {
        //     var locationElement = locationElements[n];
        //     if (locationElement.inInventory && (locationElement.capacity + this.totalCapacity > 100)) {
        //         locationElement.disable()
        //         // if (d[locationElement.capacity] !== undefined)
        //         d[locationElement.capacity] = false
        //         // else
        //         //     d[locationElement.capacity] =
        //     } else {
        //         locationElement.enable()
        //         if (d[locationElement.capacity] !== undefined)
        //             d[locationElement.capacity] = true
        //         else
        //             d[locationElement.capacity] = d[locationElement.capacity] && true
        //     }
        // }
        //
        // for (var n = 0; n < locationElements.length; n++) {
        //     var locationElement = locationElements[n];
        //     if (d[locationElement.capacity])
        //         locationElement.connectedTile?.enable()
        //     else
        //         locationElement.connectedTile?.disable()
        // }

        this.capCompletionBar?.updateValue(this.totalCapacity)
        if (this.totalCapacity == 100) this.countDown.makeAcceptable(true)
        else this.countDown.makeAcceptable(false)
    }

    #locationDragEnd = function (img) {
        const sct = this;
        return function () {
            var a = performance.now()
            let has_changed = sct.#snapToGrid(img);
            // sct.timerGrid?.updateValue(Math.round(performance.now() - a))
            if (has_changed) {
                sct.#updateTotalCapacity();
                sct.#computeRouting();
            }
        };
    }

    #locationOnDrag = function (draggable) {
        const sct = this;
        return function () {
            var img_center = [draggable.x() + draggable.width() / 2, draggable.y() + draggable.height() / 2];
            sct.#updateTotalCapacity();
            sct.#computeRouting();
        };
    }

    #isPositionInInventory(position) {
        return this.inInventoryCB(position)
    }

    #snapToGrid(draggable) {
        var img_center = [this.stageScale*(draggable.x() + draggable.width() / 2), this.stageScale*(draggable.y() + draggable.height() / 2)];
        var new_pos = [img_center[0], img_center[1]];
        if (this.#isPositionInInventory(new_pos)) {
            new_pos = [draggable.inventoryPosition[0] * this.stageScale, draggable.inventoryPosition[1] * this.stageScale,]
            draggable.inInventory = true;
            this.#clearArrows();
            this.#updateScore(null);
        } else {
            // var new_pos = [draggable.x() + draggable.width() / 2, draggable.y() + draggable.height() / 2];
            var img_max_diff = 500000;
            var gridPoints = this.gridLayer.getChildren();

            // find closest grid point
            for (var n = 0; n < gridPoints.length; n++) {
                var shape = gridPoints[n];
                var shape_x = this.stageScale*shape.x();
                var shape_y = this.stageScale*shape.y();
                let dist = Math.pow(shape_x - img_center[0], 2) + Math.pow(shape_y - img_center[1], 2);
                if (dist < img_max_diff) {
                    new_pos = [shape_x - this.stageScale*draggable.width() / 2, shape_y - this.stageScale*draggable.height() / 2];
                    img_max_diff = dist;
                }
            }
            draggable.inInventory = false;
        }
        draggable.absolutePosition({
            x: new_pos[0],
            y: new_pos[1]
        });
        var grid_pos = [new_pos[0] + this.stageScale*draggable.width() / 2, new_pos[1] + this.stageScale*draggable.height() / 2]
        let has_changed = !(grid_pos[0] === draggable.grid_pos[0] && grid_pos[1] === draggable.grid_pos[1]);
        draggable.grid_pos = grid_pos
        return has_changed
    };

    async loadConfig(json) {
        await this.#setupSolver();
        this.jsonContent = json;
        this.#loadBackgroundImg(json);
        // this.staticBackgroundLayer.cache({pixelRatio: 0.1})
        this.transportCost = json["transport_cost"] / this.imgScale; // adapt to scale
        this.#drawGridPoints(json);
        if (this.drawUI)
            this.#drawInventoryContent(json);
        this.#drawSCNetwork(json);
        // this.networkLayer.cache();
        if (this.doTutorial) {
            this.showTutorial();
        } else {
            this.countDown?.start()
        }
    }

    #drawSCNetwork(json) {
        for (let factoryId = 0; factoryId < json["factories"].length; factoryId++) {
            let factoryDict = json["factories"][factoryId];
            let size;
            if (this.width > this.height)
                size = Math.sqrt(factoryDict["capacity"] / 100) * MAX_ICON_SIZE_LANDSCAPE * this.imgScale;
            else {
                size = Math.sqrt(factoryDict["capacity"] / 100) * MAX_ICON_SIZE_VERTICAL * this.imgScale;
                size = Math.max(25, size)
            }

            let x_pos = factoryDict["x"]
            let y_pos = factoryDict["y"]

            var imageObj = new Image();
            imageObj.src = json["factory_icon_path"];
            // draw backgroundImage
            let img = new Konva.Image({
                image: imageObj,
                width: size,
                height: size,
                x: this.#scaleToImg(x_pos, "x") - size / 2,
                y: this.#scaleToImg(y_pos, "y") - size / 2,
                name: factoryDict["name"],
                draggable: false,
                shadowColor: 'black',
                shadowBlur: 4,
                shadowOffset: {x: -3, y: 3},
                shadowOpacity: 0.5,
                shadowForStrokeEnabled: false
            });

            img.customType = "factory";
            img.capacity = factoryDict["capacity"];
            this.networkLayer.add(img);
            this.factories.add(img);
        }

        for (let supplierId = 0; supplierId < json["supplier"].length; supplierId++) {
            let supplierDict = json["supplier"][supplierId];
            let size = Math.sqrt(supplierDict["capacity"] / 100) * MAX_ICON_SIZE_VERTICAL * this.imgScale;
            let x_pos = supplierDict["x"]
            let y_pos = supplierDict["y"]

            var imageObj = new Image();
            imageObj.src = json["supplier_icon_path"];
            // draw backgroundImage
            let img = new Konva.Image({
                image: imageObj,
                width: size,
                height: size,
                x: this.#scaleToImg(x_pos, "x") - size / 2,
                y: this.#scaleToImg(y_pos, "y") - size / 2,
                name: supplierDict["name"],
                draggable: false,
                shadowColor: 'black',
                shadowBlur: 4,
                shadowOffset: {x: -3, y: 3},
                shadowOpacity: 0.5,
                shadowForStrokeEnabled: false
            });

            img.customType = "supplier";
            img.capacity = supplierDict["capacity"];
            this.networkLayer.add(img);
            this.suppliers.add(img);
        }
    }

    #drawInventoryContent(json) {
        if (this.width > this.height)
            this.#drawInventoryLandscapeMode(json);
        else
            this.#drawInventoryVerticalMode(json);
    }

    #drawInventoryVerticalMode(json) {
        const group_label_y = this.height - INVENTORY_HEIGHT * 1.5;
        this.inInventoryCB = function (position) {
            return position[1] >= group_label_y * this.stageScale
        }
        var group_label_x = INVENTORY_PADDING_VERTICAL;
        var locationGroupId = 1;
        const tileHeight = 200;
        const usableWidth = this.width - 2 * INVENTORY_PADDING_VERTICAL;
        const tileWidth = (usableWidth + INVENTORY_SPACING) / Object.keys(json["base_locations"]).length - INVENTORY_SPACING;
        for (var location_group in json["base_locations"]) {
            let tile = new TileCardCircle({
                x: group_label_x + 90, y: group_label_y,
                radius: tileWidth / 2.6,
                header: json["base_locations"][location_group]["title"],
                footer: `${json["base_locations"][location_group]["cost"]}${VW_DOLLAR_SIGN}`,
                backGroundColor: "white", outlineWidth: 1,
                labelFontSize: 22, headerPerc: 0.3
            })
            this.inventoryLayer.add(tile);
            let offset = 10;
            for (let groupCount = 0; groupCount < json["base_locations"][location_group]["number"]; groupCount++) {
                let capacity = json["base_locations"][location_group]["capacity"];
                let cost = json["base_locations"][location_group]["cost"];
                let size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE_VERTICAL * this.imgScale * 1.2;

                var loc = new Location({
                    x: tile.centerXY().x,
                    y: tile.centerXY().y + 27 * Math.sqrt(capacity / 100),
                    size: size,
                    img_url: json["warehouse_icon_path"],
                    cost: cost,
                    // offsetY: 100,
                    capacity: capacity,
                    connectedTile: tile
                })
                // loc.onDragStart(() => {this.#clearArrows()})
                loc.onDrag(this.#locationDragEnd(loc))
                this.draggablesLayer.add(loc);
            }
            // if ((locationGroupId % 2) === 0) group_label_y += tileHeight + INVENTORY_PADDING_VERTICAL;
            // if ((locationGroupId % 2) === 1) {
            group_label_x += tileWidth + INVENTORY_SPACING;
            // } else {
            //     group_label_x -= tileWidth + INVENTORY_PADDING_VERTICAL
            // }
            locationGroupId += 1;
        }
    }

    #drawInventoryLandscapeMode(json) {
        var group_label_y = 470;
        var group_label_x = INVENTORY_PADDING_LANDSCAPE;
        var locationGroupId = 1;
        const tileHeight = 150;
        const tileWidth = (INVENTORY_WIDTH - 3 * INVENTORY_PADDING_LANDSCAPE) / 2;
        for (var location_group in json["base_locations"]) {
            let tile = new TileCardBox({
                x: group_label_x, y: group_label_y,
                width: tileWidth, height: tileHeight,
                header: json["base_locations"][location_group]["title"],
                footer: `${json["base_locations"][location_group]["cost"]}${VW_DOLLAR_SIGN}`,
                backGroundColor: "black", outlineWidth: 1,
                labelFontSize: 16
            })
            this.inventoryLayer.add(tile);
            for (let groupCount = 0; groupCount < json["base_locations"][location_group]["number"]; groupCount++) {
                let capacity = json["base_locations"][location_group]["capacity"];
                let cost = json["base_locations"][location_group]["cost"];
                let size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE_LANDSCAPE * 0.75 * this.imgScale;
                var loc = new Location({
                    x: tile.centerXY().x,
                    y: tile.centerXY().y + size / 4,
                    size: size,
                    img_url: json["warehouse_icon_path"],
                    cost: cost,
                    capacity: capacity,
                    connectedTile: tile
                })
                // loc.onDragStart(() => {this.#clearArrows();console.log("Cleared")})
                loc.onDrag(this.#locationDragEnd(loc))
                this.draggablesLayer.add(loc);
            }
            if ((locationGroupId % 2) === 0) group_label_y += tileHeight + INVENTORY_PADDING_LANDSCAPE;
            if ((locationGroupId % 2) === 1) {
                group_label_x += tileWidth + INVENTORY_PADDING_LANDSCAPE;
            } else {
                group_label_x -= tileWidth + INVENTORY_PADDING_LANDSCAPE
            }
            locationGroupId += 1;
        }
    }

    #drawGridPoints(json) {
        var grid_points = json["grid_points"];
        // draw shape overlays
        for (let n = 0; n < grid_points.length; n++) {
            var point = grid_points[n];

            var gridOverlay = new Konva.Circle({
                x: this.#scaleToImg(point[0], "x"),
                y: this.#scaleToImg(point[1], "y"),
                radius: 5,
            });
            this.gridLayer.add(gridOverlay);
        }
    }

    #scaleToImg(pixel, xy) {
        // if (!this.drawUI) {
        //     return pixel * this.imgScale
        // }
        if (this.width > this.height) {
            if (xy === "x") return pixel * this.imgScale + MAP_OFFSET_X
            if (xy === "y") return pixel * this.imgScale
        } else {
            if (xy === "x") return pixel * this.imgScale
            if (xy === "y") return pixel * this.imgScale // + MAP_OFFSET_Y
        }
    }

    #scaleFromImg(pixel, xy) {
        // if (!this.drawUI) {
        //     return pixel / this.imgScale
        // }
        if (this.width > this.height) {
            if (xy === "x") return (pixel - MAP_OFFSET_X) / this.imgScale
            if (xy === "y") return pixel / this.imgScale
        } else {
            if (xy === "x") return pixel / this.imgScale / this.stageScale
            if (xy === "y") return pixel / this.imgScale / this.stageScale
        }
    }

    #loadBackgroundImg(json) {
        // background_path
        var imageObjSea = new Image();
        imageObjSea.src = json["background_path"];
        // draw backgroundImage
        const backgroundSea = new Konva.Image({
            image: imageObjSea,
            x: 0,
            y: 0,
            width: this.width,
            height: this.height,
            shadowColor: 'black',
            shadowBlur: 10,
            shadowOffset: {x: -10, y: 10},
            shadowOpacity: 0.5,
            shadowForStrokeEnabled: false
        });
        this.staticBackgroundLayer.add(backgroundSea);
        backgroundSea.moveToBottom();

        var imageObj = new Image();
        imageObj.src = json["map_path"];
        // draw backgroundImage
        this.backgroundImage = new Konva.Image({
            image: imageObj,
            x: 0,
            y: 0,
            shadowColor: 'black',
            shadowBlur: 10,
            shadowOffset: {x: -10, y: 10},
            shadowOpacity: 0.5,
            shadowForStrokeEnabled: false
        });
        this.staticBackgroundLayer.add(this.backgroundImage);
        this.backgroundImage.moveToBottom();
        this.backgroundImage.moveUp();

        var imgRatio = json["map_size"]["width"] / json["map_size"]["height"];
        const imgScaleY = this.height / json["map_size"]["height"];
        const imgScaleX = this.width / json["map_size"]["width"];
        if (this.height < this.width) {
            this.imgScale = imgScaleY
            imageObj.height = this.height;
            imageObj.width = this.height * imgRatio;
        } else {
            this.imgScale = imgScaleX;
            imageObj.width = this.width;
            imageObj.height = this.width / imgRatio;
        }

        this.backgroundImage.setAttrs({
            x: this.#scaleToImg(0, "x"),
            y: this.#scaleToImg(0, "y")
        })

        // console.log("Caching...")
        // this.backgroundImage.cache({ pixelRatio: .3});
        // console.log("Caching done")
    }

    getModelStr() {
        var varCounter = 1;
        var constrCounter = 1;
        var in_flow = {};
        var out_flow = {};

        var objective = " obj: "
        var constraints = ""
        const transportCost = this.transportCost;
        const sct = this;
        this.placedLocations.forEach(function (l) {
            var flowConstr = ` c${constrCounter}: `
            sct.factories.forEach(function (f) {
                let varName = `Fout[${l.name()},${f.name()}]`;
                // let varName = `x${varCounter}`;
                out_flow[[l.name(), f.name()]] = varName;
                varCounter += 1;
                const fCenterX = f.x() + f.width() / 2;
                const fCenterY = f.y() + f.height() / 2;
                let cost = Math.sqrt(Math.pow(fCenterX - l.grid_pos[0] / sct.stageScale, 2) + Math.pow(fCenterY - l.grid_pos[1] / sct.stageScale, 2)) * transportCost;
                // console.log([fCenterX, fCenterY, l.grid_pos[0], l.grid_pos[1]])
                objective += ` + ${cost} ${varName}`
                flowConstr += ` + ${varName}`
            });
            sct.suppliers.forEach(function (s) {
                let varName = `Fin[${s.name()},${l.name()}]`;
                // let varName = `x${varCounter}`;
                in_flow[[s.name(), l.name()]] = varName;
                varCounter += 1;
                const sCenterX = s.x() + s.width() / 2;
                const sCenterY = s.y() + s.height() / 2;
                let cost = Math.sqrt(Math.pow(sCenterX - l.grid_pos[0] / sct.stageScale, 2) + Math.pow(sCenterY - l.grid_pos[1] / sct.stageScale, 2)) * transportCost;
                objective += ` + ${cost} ${varName}`
                flowConstr += ` - ${varName}`
            })
            flowConstr += " = 0";
            constraints += flowConstr + "\n";
            constrCounter += 1;
        })

        // constraints +=
        //     " c4: + Fin[S1,Loc6] + Fin[S2,Loc6] + Fin[S3,Loc6] + Fin[S4,Loc6] <= 50\n" +
        //     " c5: + Fin[S1,Loc10] + Fin[S2,Loc10] + Fin[S3,Loc10] + Fin[S4,Loc10] <= 25\n" +
        //     " c6: + Fin[S1,Loc11] + Fin[S2,Loc11] + Fin[S3,Loc11] + Fin[S4,Loc11] <= 25\n" +
        //     " c7: + Fin[S1,Loc6] + Fin[S1,Loc10] + Fin[S1,Loc11] <= 60\n" +
        //     " c8: + Fin[S2,Loc6] + Fin[S2,Loc10] + Fin[S2,Loc11] <= 10\n" +
        //     " c9: + Fin[S3,Loc6] + Fin[S3,Loc10] + Fin[S3,Loc11] <= 20\n" +
        //     " c10: + Fin[S4,Loc6] + Fin[S4,Loc10] + Fin[S4,Loc11] <= 10\n" +
        //     " c11: + Fout[Loc6,F1] + Fout[Loc10,F1] + Fout[Loc11,F1] = 30\n" +
        //     " c12: + Fout[Loc6,F2] + Fout[Loc10,F2] + Fout[Loc11,F2] = 20\n" +
        //     " c13: + Fout[Loc6,F3] + Fout[Loc10,F3] + Fout[Loc11,F3] = 40\n" +
        //     " c14: + Fout[Loc6,F4] + Fout[Loc10,F4] + Fout[Loc11,F4] = 10\n"
        this.placedLocations.forEach(function (l) {
            var locCapConstr = ` c${constrCounter}:`;
            sct.suppliers.forEach(function (s) {
                let varName = in_flow[[s.name(), l.name()]];
                locCapConstr += ` + ${varName}`
            })
            locCapConstr += ` <= ${l.capacity}`
            constraints += locCapConstr + "\n";
            constrCounter += 1;
        })

        this.suppliers.forEach(function (s) {
            var suppCapConstr = ` c${constrCounter}:`;
            sct.placedLocations.forEach(function (l) {
                let varName = in_flow[[s.name(), l.name()]];
                suppCapConstr += ` + ${varName}`
            })
            suppCapConstr += ` <= ${s.capacity}`
            constraints += suppCapConstr + "\n";
            constrCounter += 1;
        })

        this.factories.forEach(function (f) {
            var facCapConstr = ` c${constrCounter}:`;
            sct.placedLocations.forEach(function (l) {
                let varName = out_flow[[l.name(), f.name()]]
                facCapConstr += ` + ${varName}`
            })
            facCapConstr += ` = ${f.capacity}`
            constraints += facCapConstr + "\n";
            constrCounter += 1;
        })

        let modelStr = "Minimize\n"
        return modelStr + objective + "\nSubject To\n" + constraints + "End"
    }

    #computeRouting() {
        if (this.totalCapacity >= 100) {
            // console.time('create')
            let txt = this.getModelStr();
            // timerFormulation
            // console.timeEnd('create')
            // this.modelWorker.postMessage(txt);
            // console.time('solve')
            // alert('It took ' + (b - a) + ' ms.');
            let solution;
            if (this.solutionDict[txt] === undefined) {
                solution = this.highs.solve(txt);
                this.solutionDict[txt] = solution
            } else {
                solution = this.solutionDict[txt]
            }

            // console.timeEnd('solve')
            // console.log(solution)
            // console.time('plot')
            this.#solutionHandler(solution);
            // console.timeEnd('plot')
        }
    }
}

class CompletionBar extends Konva.Group {
    constructor({
                    x = 0, y = 0,
                    width = 0, height = 0,
                    barColor = "green", outlineColor = "grey",
                    capacity = 100, orientation = "horizontal",
                    outlineWidth = 2, backGroundColor = null,
                    label = "", showValue = true,
                    fontColor = barColor, barHeight = undefined,
                    labelFontSize = 12, formattingCB = (val) => {
            return `${val}`
        }
                } = {}) {
        super();
        this.containerX = x;
        this.containerY = y;
        this.containerWidth = width;
        this.containerHeight = height;
        this.barColor = barColor;
        this.outlineColor = outlineColor;
        this.backGroundColor = backGroundColor;
        this.containerCapacity = capacity;
        this.containerOrientation = orientation
        this.outlineWidth = outlineWidth;
        this.label = label;
        this.fontColor = fontColor;
        this.labelFontSize = labelFontSize;
        this.showValue = showValue;
        this.value = null;
        this._barHeight = barHeight;
        this.formattingCB = formattingCB;
        this.#buildElements();
    }

    get barHeight() {
        if (this._barHeight !== undefined) return this._barHeight
        if (this.label || this.showValue) {
            return Math.max(this.containerHeight - this.labelFontSize * 2 - this.outlineWidth * 2, 0)
        }
        return this.containerHeight
    }

    #buildElements() {
        var label = null;
        if (this.label) {
            label = new Konva.Text({
                fontSize: this.labelFontSize,
                // fontStyle: "bold",
                text: this.label,
                fill: this.fontColor,
                y: this.containerY + this.outlineWidth * 2 + 5,
                x: this.containerX + this.outlineWidth * 2
            })
        }

        if (this.showValue) {
            this.valueText = new Konva.Text({
                fontSize: this.labelFontSize,
                // fontStyle: "bold",
                align: "right",
                text: this.formattingCB(0),
                fill: this.barColor,
                y: this.containerY + this.containerHeight - this.barHeight + this.outlineWidth * 2 + 5,
                x: this.containerX,
                width: this.containerWidth - (this.outlineWidth * 2 + 5)
            })
        }


        this.capContainer = new Konva.Rect({
            y: this.containerY + this.containerHeight - this.barHeight,
            x: this.containerX,
            width: this.containerWidth,
            height: this.barHeight,
            fill: null,
            cornerRadius: 0,
            stroke: this.outlineColor,
            strokeWidth: this.outlineWidth
        });
        if (this.containerOrientation === "vertical") {
            // bottom to top
            // todo: fix for horizontal
            this.capFilled = new Konva.Rect({
                y: this.capContainer.y() + this.capContainer.height(),
                x: this.capContainer.x(),
                width: this.capContainer.width(),
                height: 0,
                fill: this.barColor,
                cornerRadius: this.capContainer.cornerRadius(),

            });
        }
        if (this.containerOrientation === "horizontal" || this.containerOrientation === "landscape") {
            // left to right
            this.capFilled = new Konva.Rect({
                y: this.capContainer.y(),//, + this.containerHeight - this.barHeight,
                x: this.capContainer.x(),
                width: 0,
                height: this.barHeight,
                // fill: this.barColor,
                cornerRadius: this.capContainer.cornerRadius(),
                fillLinearGradientStartPoint: {x: 0, y: 1},
                fillLinearGradientEndPoint: {x: this.containerWidth, y: 1},
                fillLinearGradientColorStops: [0, 'rgb(166, 46, 71)',
                    1, 'rgb(244, 6, 55)'],
            });
        }

        if (this.containerOrientation === "circular") {
            // left to right
            this.capFilled = new Konva.Arc({
                x: this.capContainer.x() + Math.max(this.containerHeight, this.containerWidth) / 2,
                y: this.capContainer.y() + Math.max(this.containerHeight, this.containerWidth) / 2,
                innerRadius: Math.max(this.containerHeight, this.containerWidth) / 2 - this.barHeight * 1.5,
                outerRadius: Math.max(this.containerHeight, this.containerWidth) / 2 - 2,
                angle: 0,
                fill: 'green',
                stroke: 'black',
                strokeWidth: 0,
                rotation: 270
            });
        }

        if (this.backGroundColor) {
            if (this.containerOrientation === "circular") {
                this.capContainerBackground = new Konva.Circle({
                    x: this.capContainer.x() + Math.max(this.containerHeight, this.containerWidth) / 2,
                    y: this.capContainer.y() + Math.max(this.containerHeight, this.containerWidth) / 2,
                    radius: Math.max(this.containerHeight, this.containerWidth) / 2,
                    fill: 'white',
                    stroke: 'black',
                    strokeWidth: 0.5,
                    opacity: 0.9
                });
                var capBg = new Konva.Arc({
                    x: this.capContainer.x() + Math.max(this.containerHeight, this.containerWidth) / 2,
                    y: this.capContainer.y() + Math.max(this.containerHeight, this.containerWidth) / 2,
                    innerRadius: this.capFilled.innerRadius(),
                    outerRadius: Math.max(this.containerHeight, this.containerWidth) / 2,
                    angle: 360,
                    fill: 'rgb(87, 87, 87)',
                    stroke: 'black',
                    strokeWidth: 0,
                    opacity: 1
                });
                this.add(this.capContainerBackground);
                this.add(capBg);

                this.valueText.setAttrs({
                    x: capBg.x() - 4,
                    y: capBg.y() - capBg.innerRadius() + 7,
                    align: 'left',
                    verticalAlign: "middle",
                    width: 40,
                    fontStyle: "normal",
                })

                label?.setAttrs({
                    x: capBg.x() - 4,
                    y: capBg.y() - capBg.innerRadius() + 22,
                    fontStyle: "normal"
                })
            } else {
                this.capContainerBackground = new Konva.Rect({
                    y: this.containerY + this.containerHeight - this.barHeight,
                    x: this.containerX,
                    width: this.containerWidth,
                    height: this.barHeight,
                    fill: this.backGroundColor,
                    cornerRadius: this.capContainer.cornerRadius(),
                    opacity: 0.7,
                });
                this.add(this.capContainerBackground)
            }

        }
        if (label) this.add(label)
        if (this.showValue) this.add(this.valueText)
        this.add(this.capFilled);
        label.moveToTop();
        this.valueText.moveToTop();
        if (this.containerOrientation !== "circular") this.add(this.capContainer);
        else {
            var offsetX = 3
            this.add(new Konva.Line({
                points: [capBg.x(), capBg.y() - capBg.innerRadius() + offsetX,
                    capBg.x(), capBg.y() - capBg.outerRadius()],
                stroke: "black", strokeWidth: 1
            }))
            this.add(new Konva.Line({
                points: [capBg.x() + capBg.outerRadius(), capBg.y(),
                    capBg.x() + capBg.innerRadius(), capBg.y()],
                stroke: "black", strokeWidth: 1, opacity: 0.8
            }))
            this.add(new Konva.Line({
                points: [capBg.x(), capBg.y() + capBg.innerRadius(),
                    capBg.x(), capBg.y() + capBg.outerRadius()],
                stroke: "black", strokeWidth: 1, opacity: 0.8
            }))
            this.add(new Konva.Line({
                points: [capBg.x() - capBg.outerRadius(), capBg.y(),
                    capBg.x() - capBg.innerRadius(), capBg.y()],
                stroke: "black", strokeWidth: 1, opacity: 0.8
            }))
        }
    }

    updateValue(value) {
        if (this.containerOrientation === "vertical") {
            let newHeight = this.capContainer.height() * value / this.containerCapacity;
            let newY = this.capContainer.y() + this.capContainer.height() - newHeight;
            this.capFilled.setAttrs({
                height: newHeight,
                y: newY
            });
        }
        if (this.containerOrientation === "horizontal" || this.containerOrientation === "landscape") {
            let newWidth = this.capContainer.width() * value / this.containerCapacity;
            // let newY = this.capContainer.y() + this.capContainer.height() - newHeight;
            this.capFilled.setAttrs({
                width: newWidth,
                // y: newY
            });
            if (value !== null)
                this.valueText.text(this.formattingCB(value))
            else
                this.valueText.text("-")
        }

        if (this.containerOrientation === "circular") {
            let newAngle = 360 * value / this.containerCapacity;
            // let newY = this.capContainer.y() + this.capContainer.height() - newHeight;
            this.capFilled.setAttrs({
                angle: newAngle,
                // y: newY
            });
            if (value !== null)
                this.valueText.text(this.formattingCB(value))
            else
                this.valueText.text("-")
        }
        this.value = value;
    }
}


class TileCardCircle extends Konva.Group {
    constructor({
                    x = 0, y = 0,
                    radius = 0,
                    outlineColor = "gray",
                    header = "", footer = "",
                    outlineWidth = 2, backGroundColor = null,
                    labelFontSize = 12, headerPerc = 0.25, footerPerc = 0.25,
                    innaerPadding = 5
                } = {}) {
        super();
        this.containerX = x;
        this.containerY = y;
        this.containerRadius = radius;
        this.outlineColor = outlineColor;
        this.backGroundColor = backGroundColor;
        this.outlineWidth = outlineWidth;
        this.header = header;
        this.footer = footer;
        this.labelFontSize = labelFontSize;
        this.headerPerc = headerPerc;
        this.footerPerc = footerPerc;
        this.innerPadding = innaerPadding;
        this.#buildElements();
    }

    #buildElements() {
        this.tileContainer = new Konva.Circle({
            x: this.containerX + this.containerRadius,
            y: this.containerY + this.containerRadius,
            radius: this.containerRadius,
            // height: this.containerHeight,
            stroke: this.outlineColor,
            fill: this.backGroundColor,
            strokeWidth: this.outlineWidth
        })
        this.tileInnerContainer = new Konva.Line({
            points: [this.containerX + this.containerRadius * 0.4, this.containerY + this.headerPerc * (2 * this.containerRadius),
                this.containerX + this.containerRadius * 1.6, this.containerY + this.headerPerc * (2 * this.containerRadius)],
            stroke: "black",
            strokeWidth: this.outlineWidth
        })
        this.groupHeader = new Konva.Text({
            x: this.tileContainer.x() - this.containerRadius,
            y: this.tileContainer.y() - this.containerRadius + this.innerPadding,
            width: 2 * this.containerRadius,
            height: 2 * this.containerRadius * this.headerPerc,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.header}`,
            fill: "black"
        });
        this.groupFooter = new Konva.Text({
            x: this.tileContainer.x() - this.containerRadius,
            y: this.tileContainer.y() + this.containerRadius - this.innerPadding - 2 * this.containerRadius * this.footerPerc,
            width: 2 * this.containerRadius,
            height: 2 * this.containerRadius * this.footerPerc,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.footer}`,
            fill: "black"
        });
        this.add(this.tileContainer);
        this.add(this.tileInnerContainer);
        this.add(this.groupHeader);
        this.add(this.groupFooter);
    }

    centerXY() {
        const x = this.tileContainer.x() // + 0.5 * this.containerWidth
        const y = this.tileContainer.y() //this.tileInnerContainer.y() + 0.5 * (this.groupFooter.y() - this.tileInnerContainer.y())
        return {x, y}
    }

    disable() {
        [//this.tileContainer,
            this.groupHeader, this.groupFooter, this.tileInnerContainer].forEach((el) => {
            el?.setAttrs({opacity: 0.5})
        })
    }

    enable() {
        [this.tileContainer, this.groupHeader, this.groupFooter, this.tileInnerContainer].forEach((el) => {
            el?.setAttrs({opacity: 1})
        })
    }
}

class TileCardBox extends Konva.Group {
    constructor({
                    x = 0, y = 0,
                    width = 0, height = 0,
                    outlineColor = "gray",
                    header = "", footer = "",
                    outlineWidth = 2, backGroundColor = null,
                    labelFontSize = 12, headerPerc = 0.25, footerPerc = 0.25,
                    innaerPadding = 5
                } = {}) {
        super({draggable: true});
        this.containerX = x;
        this.containerY = y;
        this.containerWidth = width;
        this.containerHeight = height;
        this.outlineColor = outlineColor;
        this.backGroundColor = backGroundColor;
        this.outlineWidth = outlineWidth;
        this.header = header;
        this.footer = footer;
        this.labelFontSize = labelFontSize;
        this.headerPerc = headerPerc;
        this.footerPerc = footerPerc;
        this.innerPadding = innaerPadding;
        this.#buildElements();
    }

    #buildElements() {
        this.tileContainer = new Konva.Rect({
            x: this.containerX,
            y: this.containerY,
            width: this.containerWidth,
            height: this.containerHeight,
            stroke: this.outlineColor,
            fill: this.backGroundColor,
            strokeWidth: this.outlineWidth
        })
        this.tileInnerContainer = new Konva.Rect({
            x: this.containerX,
            y: this.containerY + this.headerPerc * this.containerHeight,
            width: this.containerWidth,
            height: 1, //tileHeight -  + 1/2 * tileHeight,
            stroke: this.outlineColor,
            strokeWidth: this.outlineWidth
        })
        this.groupHeader = new Konva.Text({
            x: this.tileContainer.x() + this.innerPadding,
            y: this.tileContainer.y() + this.innerPadding,
            width: this.tileContainer.width() - 2 * this.innerPadding,
            height: this.tileContainer.height() * this.headerPerc - 2 * this.innerPadding,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.header}`,
            fill: "white"
        });
        this.groupFooter = new Konva.Text({
            x: this.tileContainer.x() + this.innerPadding,
            y: this.tileContainer.y() + this.innerPadding + (1 - this.footerPerc) * this.containerHeight,
            width: this.tileContainer.width() - 2 * this.innerPadding,
            height: this.tileContainer.height() * this.footerPerc - 2 * this.innerPadding,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.footer}`,
            fill: "white"
        });
        this.add(this.tileContainer);
        this.add(this.tileInnerContainer);
        this.add(this.groupHeader);
        this.add(this.groupFooter);
    }

    centerXY() {
        const x = this.containerX + 0.5 * this.containerWidth
        const y = this.tileInnerContainer.y() + 0.5 * (this.groupFooter.y() - this.tileInnerContainer.y())
        return {x, y}
    }

    disable() {
        [this.tileContainer, this.tileInnerContainer, this.groupHeader, this.groupFooter].forEach((el) => {
            el.setAttrs({opacity: 0.5})
        })
    }

    enable() {
        [this.tileContainer, this.tileInnerContainer, this.groupHeader, this.groupFooter].forEach((el) => {
            el.setAttrs({opacity: 1})
        })
    }
}

class Location extends Konva.Image {
    static locationCounter = 0;

    constructor({
                    x, y,
                    img_url = 0,
                    size,
                    alignCenter = true,
                    capacity,
                    cost, connectedTile = null,
                    draggable = true
                } = {}) {
        const x_pos = x + ((alignCenter) ? -size / 2 : 0);
        const y_pos = y + ((alignCenter) ? -size / 2 : 0);
        super({
            x: x_pos,
            y: y_pos,
            width: size,
            height: size,
            name: `Loc${Location.locationCounter++}`,
            draggable: draggable,
            shadowColor: 'black',
            shadowBlur: 4,
            shadowOffset: {x: -3, y: 3},
            shadowOpacity: 0.5,
            shadowForStrokeEnabled: false
        });
        Konva.Image.fromURL(img_url, (img) => {
            this.image(img.image());
            this.cache();
            this.filters([Konva.Filters.Brighten]);
        })

        this.inventoryPosition = [this.x(), this.y()];
        this.inInventory = true;
        this.capacity = capacity;
        this.cost = cost;
        this.grid_pos = [null, null];
        this.connectedTile = connectedTile;
        this.cache();
    }

    onDrag(cb) {
        this.on('dragmove', cb);
    }

    onDragEnd(cb) {
        this.on('dragend', cb);
    }

    onDragStart(cb) {
        this.on('dragstart', cb);
    }

    disable() {
        this.brightness(-0.4);
        this.setAttrs({draggable: false})
        // this.connectedTile?.disable();
    }

    enable() {
        this.brightness(0);
        this.setAttrs({draggable: true});
        // this.connectedTile?.enable();
    }

}

class CountDown extends Konva.Group {
    // constructor(x, y, width, height, maxSeconds) {
    constructor({
                    x, y,
                    width, height, maxSeconds,
                    onEndCB = () => {
                    },
                    onAcceptCB = () => {
                    },
                    onAbortCB = () => {
                    }
                } = {}) {
        super();
        // super({draggable: true});
        this.containerX = x;
        this.containerY = y;
        this.containerWidth = width;
        this.containerHeight = height;
        this.maxSeconds = maxSeconds
        this.currentSeconds = maxSeconds;

        this.onEndCB = onEndCB;
        this.onAcceptCB = onAcceptCB;
        this.onAbortCB = onAbortCB;

        this.toPause = false;
        this.isAcceptable = false;
        this.#setupElements()
    }

    #setupElements() {
        this.txt = new Konva.Text({
            x: this.containerX + this.containerHeight,
            y: this.containerY,
            width: this.containerWidth - 2 * this.containerHeight,
            height: this.containerHeight,
            fontSize: 22,
            text: this.secToStr(this.maxSeconds),
            align: "center",
            verticalAlign: "middle",
            fill: null
        })

        let background = new Konva.Rect({
            x: this.containerX,
            y: this.containerY,
            width: this.containerWidth,
            height: this.containerHeight,
            fill: null,
            stroke: null,
            strokeWidth: 1,
            opacity: 0.8
        })

        this.acceptButtonBg = new Konva.Circle({
            x: this.containerX + this.containerWidth - this.containerHeight + this.containerHeight / 2,
            y: this.containerY + this.containerHeight / 2,
            radius: this.containerHeight / 2,
            // height: this.containerHeight,
            stroke: "white",
            strokeWidth: 1,
            fill: "rgb(218, 218, 218)",
        })
        this.acceptButton = new Konva.Text({
            x: this.containerX + this.containerWidth - this.containerHeight,
            y: this.containerY + 1,
            width: this.containerHeight,
            height: this.containerHeight,
            text: "✓",
            fontSize: 22,
            weight: "bold",
            align: "center",
            verticalAlign: "middle",
            fill: "white"
        })
        this.denyButtonBg = new Konva.Circle({
            x: this.containerX + this.containerHeight / 2,
            y: this.containerY + this.containerHeight / 2,
            radius: this.containerHeight / 2,
            // height: this.containerHeight,
            stroke: "white",
            strokeWidth: 1,
            fill: "red"
        })
        this.denyButton = new Konva.Text({
            x: this.containerX,
            y: this.containerY + 1,
            width: this.containerHeight,
            height: this.containerHeight,
            text: "X",
            weight: "bold",
            fontSize: 22,
            align: "center",
            verticalAlign: "middle",
            fill: "white",
        })

        this.acceptButton.on("tap", () => {
            if (this.isAcceptable) this.onAcceptCB();
        })
        this.acceptButton.on("mousedown", () => {
            if (this.isAcceptable) this.onAcceptCB();
        })
        this.denyButton.on("tap", this.onAbortCB)
        this.denyButton.on("mousedown", this.onAbortCB)

        this.add(background)
        this.add(this.acceptButtonBg)
        this.add(this.acceptButton)
        this.add(this.denyButtonBg)
        this.add(this.denyButton)
        this.add(this.txt)

        // const cfl = new CustomFontLoader("Segment7Standard")
        // cfl.whenFontIsLoaded(() => {
        //     this.txt.fontFamily('Segment7Standard');
        //     this.txt.fill("black");
        // })
    }

    secToStr(secs) {
        let minutes = Math.floor(secs / 60);
        let seconds = secs % 60;
        var txt = ""
        if (minutes < 10) {
            txt = `0${minutes}:`
        } else {
            txt = `${minutes}:`
        }

        if (seconds < 10) {
            txt += `0${seconds}`
        } else {
            txt += `${seconds}`
        }
        return txt
    }

    start() {
        setTimeout(this.#reduceOne(), 1000)
    }

    #reduceOne() {
        const cd = this;
        return function () {
            cd.txt.text(cd.secToStr(cd.currentSeconds--))
            if (!cd.toPause && cd.currentSeconds >= 0) {
                setTimeout(cd.#reduceOne(), 1000)
            } else {
                if (cd.currentSeconds === -1) {
                    cd.txt.text(cd.secToStr(0))
                    cd.onEndCB()
                }
            }

        }
    }

    pause() {
        this.toPause = true;
    }

    makeAcceptable(state) {
        this.isAcceptable = state
        if (state) {
            this.acceptButtonBg.setAttrs({fill: "green"})
        } else {
            this.acceptButtonBg.setAttrs({fill: "rgb(218, 218, 218)"})
        }
    }
}

class CustomFontLoader {
    constructor(font_name) {
        // FONT LOADING DETECTION CODE:
        var canvas = document.createElement('canvas');
        this.ctx = canvas.getContext('2d');
        this.ctx.font = `normal 20px ${font_name}`;

        this.isFontLoaded = false;
        this.TEXT_TEXT = 'Some test text;';
        var initialMeasure = this.ctx.measureText(this.TEXT_TEXT);
        this.initialWidth = initialMeasure.width;
    }

    whenFontIsLoaded(callback, attemptCount) {
        console.log(`attempt ${attemptCount}`)
        if (attemptCount === undefined) {
            attemptCount = 0;
        }
        if (attemptCount >= 5) {
            callback();
            return;
        }
        if (this.isFontLoaded) {
            callback();
            return;
        }
        const metrics = this.ctx.measureText(this.TEXT_TEXT);
        const width = metrics.width;
        if (width !== this.initialWidth) {
            this.isFontLoaded = true;
            callback();
        } else {
            setTimeout(() => {
                this.whenFontIsLoaded(callback, attemptCount + 1);
            }, 50);
        }
    }
}

class MessageBox extends Konva.Group {
    constructor({
                    x = 0, y = 0,
                    width = 0, height = 0,
                    outlineColor = "gray",
                    header = "", content = "",
                    outlineWidth = 2, backGroundColor = null,
                    labelFontSize = 12, innerPadding = 5, contentFontSize=10,
                    buttonRadius = 5,
                    onNext = () => {},
                    onSkip = () => {}
                } = {}) {
        super({"draggable": false});
        this.containerX = x;
        this.containerY = y;
        this.containerWidth = width;
        this.containerHeight = height;
        this.outlineColor = outlineColor;
        this.backGroundColor = backGroundColor;
        this.outlineWidth = outlineWidth;
        this.header = header;
        this.content = content;
        this.labelFontSize = labelFontSize;
        this.contentFontSize = contentFontSize;
        this.onNext = onNext;
        this.onSkip = onSkip;
        this.buttonRadius = buttonRadius
        this.innerPadding = innerPadding;
        this.#buildElements();

        this.on("dragend", () => {console.log([this.x(), this.y()])})
    }

    #buildElements() {
        this.bgTxt = new Konva.Rect({
            x: this.containerX,
            y: this.containerY,
            width: this.containerWidth,
            height: this.containerHeight,
            fill: this.backGroundColor,
            stroke: this.outlineColor,
            strokeWidth: this.outlineWidth,
            cornerRadius: 10,
        })

        this.txtHeader = new Konva.Text({
            x: this.containerX + this.innerPadding,
            y: this.containerY + this.innerPadding,
            text: this.header,
            width: this.containerWidth - 2 * this.innerPadding,
            fill: "black",
            align: "center",
            // stroke: "black",
            fontSize: this.labelFontSize,
            fontStyle: "bold"
        })

        this.txtContent = new Konva.Text({
            x: this.containerX + this.innerPadding,
            y: this.txtHeader.y() + this.txtHeader.height() + 10,
            text: this.content,
            width: this.containerWidth - 2 * this.innerPadding,
            fill: "black",
            fontSize: this.contentFontSize
        })

        this.nxtButtonBg = new Konva.Circle({
            x: this.containerX + this.containerWidth - this.innerPadding - this.buttonRadius / 2,
            y: this.containerY + this.containerHeight - this.innerPadding - this.buttonRadius / 2,
            radius: this.buttonRadius / 2,
            fill: "green",
        })

        this.skipButtonTxt = new Konva.Text({
            x: this.containerX + this.innerPadding + this.buttonRadius / 2 - this.contentFontSize/2 -5,
            y: this.containerY + this.containerHeight - this.innerPadding - this.buttonRadius / 2 -5,
            // width: this.nxtButtonBg.radius() * 2,
            // height: this.nxtButtonBg.radius() * 2,
            fill: "gray",
            fontSize: this.contentFontSize ,
            text: "SKIP",
            // align: "center",
            // verticalAlign: "middle",
            textDecoration: "underline"
        })

        this.nxtButtonTxt = new Konva.Text({
            x: this.nxtButtonBg.x() - this.nxtButtonBg.radius(),
            y: this.nxtButtonBg.y() - this.nxtButtonBg.radius(),
            width: this.nxtButtonBg.radius() * 2,
            height: this.nxtButtonBg.radius() * 2,
            fill: "white",
            fontSize: this.nxtButtonBg.radius() ,
            text: ">",
            align: "center",
            verticalAlign: "middle",
            fontStyle: "bold"
        })
        this.add(this.bgTxt)
        this.add(this.txtHeader)
        this.add(this.txtContent)
        this.add(this.nxtButtonBg)
        this.add(this.nxtButtonTxt)
        this.add(this.skipButtonTxt)

        this.nxtButtonTxt.on("click", () => {
            this.close();
            this.onNext()
        })
        this.nxtButtonTxt.on("tap", () => {
            this.close();
            this.onNext()
        })

        // this.addEventListener('keydown', function (e) {
        //     window.alert(e.keyCode)
        //     if (e.keyCode === 39) {
        //       this.onNext()
        //     }
        //     // else {
        //     //   return;
        //     // }
        //     // e.preventDefault();
        //   });

        this.skipButtonTxt.on("click", () => {
            this.close();
            this.onSkip()
        })
        this.skipButtonTxt.on("tap", () => {
            this.close();
            this.onSkip()
        })
    }

    close() {
        this.destroy()
    }

}
