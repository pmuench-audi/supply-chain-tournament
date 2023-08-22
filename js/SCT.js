// import {Module} from "./highs"

const INVENTORY_WIDTH = 250;
const INVENTORY_HEIGHT = 80;
const INVENTORY_PADDING = 20;
const MAX_ICON_SIZE = 50;
const MAP_OFFSET_X = INVENTORY_WIDTH + 50;
const MAP_OFFSET_Y = INVENTORY_HEIGHT + 100;
const VW_DOLLAR_SIGN = " 𝕍";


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
        Math.sqrt(Math.pow(to.width(), 2) + Math.pow(to.height(), 2))) / 2 * 1.1
    return [
        fromX + -radius * Math.cos(angle + Math.PI),
        fromY + radius * Math.sin(angle + Math.PI),
        toX + -radius * Math.cos(angle),
        toY + radius * Math.sin(angle),
    ];
}

const SCTEngine = class {

    constructor(container, width, height) {
        this.width = width
        this.height = height
        this.transportCost = 1;
        this.imgScale = 1;
        this.totalCapacity = 0;

        this.factories = new Set();
        this.suppliers = new Set();
        this.arrows = {};
        this.inInventoryCB = function (position) {
            return false
        }
        this.#setupStage(container);
        this.#setupSolver();
    };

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

    #clearArrows(draggable) {
        for (var key in this.arrows) {
            this.arrows[key].setAttrs({strokeWidth: 0, fillEnabled: false})
        }
    }

    getArrow(from, to) {
        let key = [from.name(), to.name()];
        var arrow = this.arrows[key];
        if (arrow !== undefined) {
            return arrow;
        } else {
            if (to.customType === "factory") {
                arrow = new Konva.Arrow({
                    stroke: 'green',
                    fill: 'green',
                    strokeWidth: 1,
                });
            } else {
                arrow = new Konva.Arrow({
                    stroke: 'blue',
                    fill: 'blue',
                    strokeWidth: 1,
                });
            }
            this.networkLayer.add(arrow);
            this.arrows[key] = arrow;
            return arrow;
        }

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
                var line = this.getArrow(s, l);
                if (inFlow > 0) {
                    const points = getConnectorPoints(s, l);
                    line.points(points)
                    line.setAttrs({strokeWidth: arrowSize * inFlow / 100, fillEnabled: true})
                } else {
                    line.setAttrs({strokeWidth: 0, fillEnabled: false})
                }
            })
            sct.factories.forEach((f) => {
                let outFlow = solution["Columns"][`Fout[${l.name()},${f.name()}]`]["Primal"];
                var line = this.getArrow(l, f);
                if (outFlow > 0) {
                    const points = getConnectorPoints(l, f);
                    line.points(points);
                    line.setAttrs({strokeWidth: arrowSize * outFlow / 100, fillEnabled: true})
                } else {
                    line.setAttrs({strokeWidth: 0, fillEnabled: false})
                }
            })
        });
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

    #setupStage(container) {
        this.stage = new Konva.Stage({
            container: container,
            width: width,
            height: height,
        });

        this.draggablesLayer = new Konva.Layer();
        this.backgroundImageLayer = new Konva.Layer();
        this.gridLayer = new Konva.Layer();
        this.inventoryLayer = new Konva.Layer();
        this.networkLayer = new Konva.Layer();

        this.stage.add(this.backgroundImageLayer);
        this.stage.add(this.gridLayer);
        this.stage.add(this.inventoryLayer);
        this.stage.add(this.networkLayer);
        this.stage.add(this.draggablesLayer);

        this.#placeInventory();

        Konva.Image.fromURL(
            "./imgs/sct_logo.png",
            (img) => {
                img.setAttrs({
                    width: 150,
                    height: 50,
                    x: 50,
                    y: 20,
                    name: "logo"
                });
                this.inventoryLayer.add(img);
            })

        let titleText = null;
        let missionText = null;
        let costText = null;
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

        const cfl = new CustomFontLoader("AudiType")
        cfl.whenFontIsLoaded(() => {
            titleText.fontFamily('AudiType');
            titleText.fill("white");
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
            label: "Placement Cost",
            capacity: 30000,
            labelFontSize: 15,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        this.inventoryLayer.add(this.palcementCostBar);

        this.countDown = new CountDown({
            x:20, y: 700,
            width: INVENTORY_WIDTH -40, height: 40,
            maxSeconds: 120,
            onEndCB: () => {console.log(`Ended with solution ${this.totalScoreBar.value}`)},
            onAbortCB: () => {open("index.html")},
            onAcceptCB: () => {console.log(`Accepted with solution ${this.totalScoreBar.value}`)}})
        this.inventoryLayer.add(this.countDown)
        this.countDown.start()
        return {titleText, missionText, costText};
    }

    #drawBarsVerticalMode(titleText, missionText) {
        titleText = new Konva.Text({
            x: 240,
            y: 25,
            fontSize: 30,
            text: "SUPPLY CHAIN TOURNAMENT",
            align: "left",
            fill: null
        })
        this.inventoryLayer.add(titleText);

        let splitter1 = new Konva.Line({
            points: [220, 15, 220, INVENTORY_HEIGHT - 15],
            fill: "white",
            stroke: "white"
        })
        this.inventoryLayer.add(splitter1);

        missionText = new Konva.Text({
            x: 20,
            y: 100,
            width: INVENTORY_WIDTH - 2 * 20,
            align: "center",
            fontSize: 12,
            fill: null,
            text: "Your mission:\nSet 100% capacity"
        })
        this.inventoryLayer.add(missionText);

        this.capCompletionBar = new CompletionBar({
            x: 20,
            y: 140,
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

        this.totalScoreBar = new CompletionBar({
            x: this.width - (INVENTORY_WIDTH - 40) - 20,
            y: 140,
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

        this.countDown = new CountDown({
            x:240, y: 140,
            width: INVENTORY_WIDTH -40, height: 40,
            maxSeconds: 120,
            onEndCB: () => {console.log(`Ended with solution ${this.totalScoreBar.value}`)},
            onAbortCB: () => {open("index.html")},
            onAcceptCB: () => {console.log(`Accepted with solution ${this.totalScoreBar.value}`)}})
        this.inventoryLayer.add(this.countDown)
        this.countDown.start()

        this.transportCostBar = new CompletionBar({
            x: this.width - (INVENTORY_WIDTH - 60) - 20,
            y: 200,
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
            x: this.width - (INVENTORY_WIDTH - 60) - 20,
            y: 250,
            width: INVENTORY_WIDTH - 60,
            height: 40,
            barColor: "white",
            outlineColor: "grey",
            orientation: "landscape",
            outlineWidth: 1,
            backGroundColor: "black",
            label: "Placement Cost",
            capacity: 30000,
            labelFontSize: 15,
            formattingCB: (val) => `${val}${VW_DOLLAR_SIGN}`
        })
        this.inventoryLayer.add(this.palcementCostBar);
        return {titleText, missionText};
    }

    #placeInventory() {
        if (this.height > this.width) {
            var rect = new Konva.Rect({
                x: 0,
                width: this.width,
                height: INVENTORY_HEIGHT,
                fill: 'black',
                stroke: 'grey',
                strokeWidth: 2
            });
            this.backgroundImageLayer.add(rect);
            this.inInventoryCB = function (position) {
                return position[1] <= INVENTORY_HEIGHT
            }
        } else {
            var rect = new Konva.Rect({
                x: 0,
                width: INVENTORY_WIDTH,
                height: height,
                fill: 'black',
                stroke: 'grey',
                strokeWidth: 2
            });
            this.backgroundImageLayer.add(rect);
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

        for (var n = 0; n < locationElements.length; n++) {
            var locationElement = locationElements[n];
            if (locationElement.inInventory && (locationElement.capacity + this.totalCapacity > 100)) {
                locationElement.disable()
            } else {
                locationElement.enable()
            }
        }

        this.capCompletionBar?.updateValue(this.totalCapacity)
        if (this.totalCapacity == 100) this.countDown.makeAcceptable(true)
        else this.countDown.makeAcceptable(false)
    }

    #locationDragEnd = function (img) {
        const sct = this;
        return function () {
            let has_changed = sct.#snapToGrid(img);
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
        var img_center = [draggable.x() + draggable.width() / 2, draggable.y() + draggable.height() / 2];
        var new_pos = [img_center[0], img_center[1]];
        if (this.#isPositionInInventory(new_pos)) {
            new_pos = [draggable.inventoryPosition[0], draggable.inventoryPosition[1],]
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
                var shape_x = shape.x();
                var shape_y = shape.y();
                let dist = Math.pow(shape_x - img_center[0], 2) + Math.pow(shape_y - img_center[1], 2);
                if (dist < img_max_diff) {
                    new_pos = [shape_x - draggable.width() / 2, shape_y - draggable.height() / 2];
                    img_max_diff = dist;
                }
            }
            draggable.inInventory = false;
        }
        draggable.absolutePosition({
            x: new_pos[0],
            y: new_pos[1]
        });
        var grid_pos = [new_pos[0] + draggable.width() / 2, new_pos[1] + draggable.height() / 2]
        let has_changed = !(grid_pos[0] === draggable.grid_pos[0] && grid_pos[1] === draggable.grid_pos[1]);
        draggable.grid_pos = grid_pos
        return has_changed
    };

    async loadConfig(json) {
        this.#loadBackgroundImg(json);
        this.transportCost = json["transport_cost"] / this.imgScale; // adapt to scale
        this.#drawGridPoints(json);
        this.#drawInventoryContent(json);
        this.#drawSCNetwork(json);
    }

    #drawSCNetwork(json) {
        for (let factoryId = 0; factoryId < json["factories"].length; factoryId++) {
            let factoryDict = json["factories"][factoryId];
            let size = Math.sqrt(factoryDict["capacity"] / 100) * MAX_ICON_SIZE;
            let x_pos = factoryDict["x"]
            let y_pos = factoryDict["y"]
            Konva.Image.fromURL(
                json["factory_icon_path"],
                (img) => {
                    img.setAttrs({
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
                    });
                    img.customType = "factory";
                    img.capacity = factoryDict["capacity"];
                    this.networkLayer.add(img);
                    this.factories.add(img);
                })
        }

        for (let supplierId = 0; supplierId < json["supplier"].length; supplierId++) {
            let supplierDict = json["supplier"][supplierId];
            let size = Math.sqrt(supplierDict["capacity"] / 100) * MAX_ICON_SIZE;
            let x_pos = supplierDict["x"]
            let y_pos = supplierDict["y"]
            Konva.Image.fromURL(
                json["supplier_icon_path"],
                (img) => {
                    img.setAttrs({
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
                    });
                    img.customType = "supplier";
                    img.capacity = supplierDict["capacity"];
                    this.networkLayer.add(img);
                    this.suppliers.add(img);
                })
        }
    }

    #drawInventoryContent(json) {
        if (this.width > this.height)
            this.#drawInventoryLandscapeMode(json);
        else
            this.#drawInventoryVerticalMode(json);
    }

    #drawInventoryVerticalMode(json) {
        const group_label_y = this.backgroundImage.height() + this.backgroundImage.y() + INVENTORY_PADDING;
        this.inInventoryCB = function (position) {return position[1] >= group_label_y}
        var group_label_x = INVENTORY_PADDING;
        var locationGroupId = 1;
        const tileHeight = 200;
        const usableWidth = this.width - 2 * INVENTORY_PADDING;
        const tileWidth = (usableWidth + INVENTORY_PADDING) / Object.keys(json["base_locations"]).length - INVENTORY_PADDING;
        for (var location_group in json["base_locations"]) {
            let tile = new TileCard({
                x: group_label_x, y: group_label_y,
                width: tileWidth, height: tileHeight,
                header: json["base_locations"][location_group]["title"],
                footer: `${json["base_locations"][location_group]["cost"]}${VW_DOLLAR_SIGN}`,
                backGroundColor: "black", outlineWidth: 1, labelFontSize: 30
            })
            this.inventoryLayer.add(tile);
            let offset = 10;
            for (let groupCount = 0; groupCount < json["base_locations"][location_group]["number"]; groupCount++) {
                let capacity = json["base_locations"][location_group]["capacity"];
                let cost = json["base_locations"][location_group]["cost"];
                let size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE;

                var loc = new Location({
                    x: tile.centerXY().x,
                    y: tile.centerXY().y,
                    size: size,
                    img_url: json["warehouse_icon_path"],
                    cost: cost,
                    capacity: capacity,
                    connectedTile: tile
                })
                loc.onDrag(this.#locationDragEnd(loc))
                this.draggablesLayer.add(loc);
            }
            // if ((locationGroupId % 2) === 0) group_label_y += tileHeight + INVENTORY_PADDING;
            // if ((locationGroupId % 2) === 1) {
                group_label_x += tileWidth + INVENTORY_PADDING;
            // } else {
            //     group_label_x -= tileWidth + INVENTORY_PADDING
            // }
            locationGroupId += 1;
        }
    }

    #drawInventoryLandscapeMode(json) {
        var group_label_y = 470;
        var group_label_x = INVENTORY_PADDING;
        var locationGroupId = 1;
        const tileHeight = 90;
        const tileWidth = (INVENTORY_WIDTH - 3 * INVENTORY_PADDING) / 2;
        for (var location_group in json["base_locations"]) {
            let tile = new TileCard({
                x: group_label_x, y: group_label_y,
                width: tileWidth, height: tileHeight,
                header: json["base_locations"][location_group]["title"],
                footer: `${json["base_locations"][location_group]["cost"]}${VW_DOLLAR_SIGN}`,
                backGroundColor: "black", outlineWidth: 1
            })
            this.inventoryLayer.add(tile);
            for (let groupCount = 0; groupCount < json["base_locations"][location_group]["number"]; groupCount++) {
                let capacity = json["base_locations"][location_group]["capacity"];
                let cost = json["base_locations"][location_group]["cost"];
                let size = Math.sqrt(capacity / 100) * MAX_ICON_SIZE * 0.75;
                var loc = new Location({
                    x: tile.centerXY().x,
                    y: tile.centerXY().y,
                    size: size,
                    img_url: json["warehouse_icon_path"],
                    cost: cost,
                    capacity: capacity,
                    connectedTile: tile
                })
                loc.onDrag(this.#locationDragEnd(loc))
                this.draggablesLayer.add(loc);
            }
            if ((locationGroupId % 2) === 0) group_label_y += tileHeight + INVENTORY_PADDING;
            if ((locationGroupId % 2) === 1) {
                group_label_x += tileWidth + INVENTORY_PADDING;
            } else {
                group_label_x -= tileWidth + INVENTORY_PADDING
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
        if (this.width > this.height) {
            if (xy === "x") return pixel * this.imgScale + MAP_OFFSET_X
            if (xy === "y") return pixel * this.imgScale
        } else {
            if (xy === "x") return pixel * this.imgScale
            if (xy === "y") return pixel * this.imgScale + MAP_OFFSET_Y
        }
    }

    #loadBackgroundImg(json) {
        var imageObj = new Image();
        imageObj.src = json["map_path"];
        // draw backgroundImage
        this.backgroundImage = new Konva.Image({
            image: imageObj,
            x: (this.height < this.width) ? MAP_OFFSET_X : 0,
            y: (this.height > this.width) ? MAP_OFFSET_Y : 0,
            shadowColor: 'black',
            shadowBlur: 10,
            shadowOffset: {x: -10, y: 10},
            shadowOpacity: 0.5,
        });
        this.backgroundImageLayer.add(this.backgroundImage);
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
                let cost = Math.sqrt(Math.pow(f.x() - l.grid_pos[0], 2) + Math.pow(f.y() - l.grid_pos[1], 2)) * transportCost;
                objective += ` + ${cost} ${varName}`
                flowConstr += ` + ${varName}`
            });
            sct.suppliers.forEach(function (s) {
                let varName = `Fin[${s.name()},${l.name()}]`;
                // let varName = `x${varCounter}`;
                in_flow[[s.name(), l.name()]] = varName;
                varCounter += 1;
                let cost = Math.sqrt(Math.pow(s.x() - l.grid_pos[0], 2) + Math.pow(s.y() - l.grid_pos[1], 2)) * transportCost;
                objective += ` + ${cost} ${varName}`
                flowConstr += ` - ${varName}`
            })
            flowConstr += " = 0";
            constraints += flowConstr + "\n";
            constrCounter += 1;
        })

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
            let txt = this.getModelStr();
            // console.log(txt);
            // this.modelWorker.postMessage(txt);
            let solution = this.highs.solve(txt);
            this.#solutionHandler(solution);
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
        this.labelFontSize = labelFontSize;
        this.showValue = showValue;
        this.value = null;
        this.formattingCB = formattingCB;
        this.#buildElements();
    }

    get barHeight() {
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
                fontStyle: "bold",
                text: this.label,
                fill: this.barColor,
                y: this.containerY + this.outlineWidth * 2 + 5,
                x: this.containerX + this.outlineWidth * 2 + 5
            })
        }

        if (this.showValue) {
            this.valueText = new Konva.Text({
                fontSize: this.labelFontSize,
                fontStyle: "bold",
                align: "right",
                text: "0",
                fill: this.barColor,
                y: this.containerY + this.outlineWidth * 2 + 5,
                x: this.containerX,
                width: this.containerWidth - (this.outlineWidth * 2 + 5)
            })
        }

        this.capContainer = new Konva.Rect({
            y: this.containerY,
            x: this.containerX,
            width: this.containerWidth,
            height: this.containerHeight,
            fill: null,
            cornerRadius: 0,
            stroke: this.outlineColor,
            strokeWidth: this.outlineWidth
        });
        if (this.containerOrientation === "vertical") {
            // todo: fix for horizontal
            this.capFilled = new Konva.Rect({
                y: this.capContainer.y() + this.capContainer.height(),
                x: this.capContainer.x(),
                width: this.capContainer.width(),
                height: 0,
                fill: this.barColor,
                cornerRadius: this.capContainer.cornerRadius()
            });
        } else {
            this.capFilled = new Konva.Rect({
                y: this.capContainer.y() + this.containerHeight - this.barHeight,
                x: this.capContainer.x(),
                width: 0,
                height: this.barHeight,
                fill: this.barColor,
                cornerRadius: this.capContainer.cornerRadius()
            });
        }
        if (this.backGroundColor) {
            this.capContainerBackground = new Konva.Rect({
                y: this.containerY,
                x: this.containerX,
                width: this.containerWidth,
                height: this.containerHeight,
                fill: this.backGroundColor,
                cornerRadius: this.capContainer.cornerRadius()
            });
            this.add(this.capContainerBackground)
        }
        if (label) this.add(label)
        if (this.showValue) this.add(this.valueText)
        this.add(this.capFilled);
        this.add(this.capContainer);
    }

    updateValue(value) {
        if (this.containerOrientation === "vertical") {
            let newHeight = this.capContainer.height() * value / this.containerCapacity;
            let newY = this.capContainer.y() + this.capContainer.height() - newHeight;
            this.capFilled.setAttrs({
                height: newHeight,
                y: newY
            });
        } else {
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
        this.value = value;
    }
}


class TileCard extends Konva.Group {
    constructor({
                    x = 0, y = 0,
                    width = 0, height = 0,
                    outlineColor = "white",
                    header = "",footer = "",
                    outlineWidth = 2, backGroundColor = null,
                    labelFontSize = 12, headerPerc=0.25, footerPerc = 0.25,
                    innaerPadding=5}= {}) {
        super();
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
            height: this.tileContainer.height() * this.headerPerc - 2*this.innerPadding,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.header}`,
            fill: this.outlineColor
        });
        this.groupFooter = new Konva.Text({
            x: this.tileContainer.x() + this.innerPadding,
            y: this.tileContainer.y() + this.innerPadding + (1 - this.footerPerc) * this.containerHeight,
            width: this.tileContainer.width() - 2 * this.innerPadding,
            height: this.tileContainer.height() * this.footerPerc - 2*this.innerPadding,
            fontFamily: 'Calibri',
            fontSize: this.labelFontSize,
            align: 'center',
            verticalAlign: "middle",
            text: `${this.footer}`,
            fill: this.outlineColor
        });
        this.add(this.tileContainer);
        this.add(this.tileInnerContainer);
        this.add(this.groupHeader);
        this.add(this.groupFooter);
    }

    centerXY(){
        const x = this.containerX + 0.5 * this.containerWidth
        const y = this.containerY + 0.5 * this.containerHeight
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

class Location extends Konva.Image{
    static locationCounter=0;
    constructor({x, y,
                img_url = 0,
                size,
                alignCenter = true,
                capacity,
                cost, connectedTile=null
                } = {}) {
        const x_pos = x + ((alignCenter)?-size / 2:0);
        const y_pos = y + ((alignCenter)?-size / 2:0);
        super({
            x: x_pos,
            y: y_pos,
            width: size,
            height: size,
            name: `Loc${Location.locationCounter++}`,
            draggable: true,
            shadowColor: 'black',
            shadowBlur: 4,
            shadowOffset: {x: -3, y: 3},
            shadowOpacity: 0.5,
        });
        Konva.Image.fromURL(img_url, (img) => {this.image(img.image());this.cache();this.filters([Konva.Filters.Brighten]);})

        this.inventoryPosition = [this.x(), this.y()];
        this.inInventory = true;
        this.capacity = capacity;
        this.cost = cost;
        this.grid_pos = [null, null];
        this.connectedTile = connectedTile;
    }

    onDrag(cb){
        this.on('dragmove', cb);
    }

    disable() {
        this.brightness(-0.4);
        this.setAttrs({draggable: false})
        this.connectedTile?.disable();
    }

    enable() {
        this.brightness(0);
        this.setAttrs({draggable: true});
        this.connectedTile?.enable();
    }

}

class CountDown extends Konva.Group{
    // constructor(x, y, width, height, maxSeconds) {
    constructor({x, y,
            width, height, maxSeconds,
            onEndCB=() => {},
            onAcceptCB= () => {},
            onAbortCB= () => {}
            } = {}) {
        super();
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
            fontSize: 30,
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
            fill: "black",
            stroke: "white",
            strokeWidth: 1
        })

        this.acceptButtonBg = new Konva.Rect({
            x: this.containerX + this.containerWidth - this.containerHeight,
            y: this.containerY,
            width: this.containerHeight,
            height: this.containerHeight,
            stroke: "white",
            strokeWidth: 1,
            fill: "black",
        })
        this.acceptButton = new Konva.Text({
            x: this.containerX + this.containerWidth - this.containerHeight,
            y: this.containerY,
            width: this.containerHeight,
            height: this.containerHeight,
            text: "✓",
            fontSize: 30,
            align: "center",
            verticalAlign: "middle",
            fill: "green"
        })
        this.denyButtonBg = new Konva.Rect({
            x: this.containerX,
            y: this.containerY,
            width: this.containerHeight,
            height: this.containerHeight,
            stroke: "white",
            strokeWidth: 1,
            fill: "gray"
        })
        this.denyButton = new Konva.Text({
            x: this.containerX,
            y: this.containerY,
            width: this.containerHeight,
            height: this.containerHeight,
            text: "X",
            fontSize: 30,
            align: "center",
            verticalAlign: "middle",
            fill: "red",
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

         const cfl = new CustomFontLoader("Segment7Standard")
            cfl.whenFontIsLoaded(() => {
                this.txt.fontFamily('Segment7Standard');
                this.txt.fill("white");
            })
    }

    secToStr(secs) {
        let minutes = Math.floor(secs / 60);
        let seconds = secs % 60;
        var txt = ""
        if (minutes < 10 ) {
            txt = `0${minutes}'`
        }else {
            txt = `${minutes}'`
        }

        if (seconds < 10 ) {
            txt += `0${seconds}`
        }else {
            txt += `${seconds}`
        }
        return txt
    }

    start() {
        setTimeout(this.#reduceOne(), 1000)
    }

    #reduceOne(){
        const cd = this;
        return function () {
            cd.txt.text(cd.secToStr(cd.currentSeconds--))
            if (!cd.toPause && cd.currentSeconds >= 0) {
                setTimeout(cd.#reduceOne(), 1000)
            }
            else {
                if (cd.currentSeconds === -1) {
                    cd.txt.text(cd.secToStr(0))
                    cd.onEndCB()
                }
            }

        }
    }

    pause(){
        this.toPause = true;
    }

    makeAcceptable(state) {
        this.isAcceptable = state
        if (state) {
            this.acceptButtonBg.setAttrs({fill: "grey"})
        } else {
            this.acceptButtonBg.setAttrs({fill: "black"})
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

