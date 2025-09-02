// get Parameters from URL
const urlParams = new URL(window.location.toLocaleString()).searchParams
// const threshold = urlParams.get('threshold');
const result = urlParams.get('result');
const transportCostVal = urlParams.get('transportCost');
const placementCostVal = urlParams.get('placementCost');
const sol = urlParams.get('sol');

const containerEl = document.getElementById('containerResult');
const containerElOpt = document.getElementById('containerOpt');
const containerElScenario1 = document.getElementById('containerScenario1');
const sctSize = Math.min(window.innerHeight, window.innerWidth) / 4;
const gameScale = window.innerWidth / 1024 * 0.75
let sct = new SCTEngine(containerEl, 1024 * gameScale , 1336 * gameScale, false, false, false)
let sct2 = new SCTEngine(containerElOpt, 1024 * gameScale, 1336 * gameScale, false, false, false)
// let sct3 = new SCTEngine(containerElScenario1, 2*sctSize, sctSize, false, false)


const response = await fetch("js/config_real.json");
const response_scen1 = await fetch("js/config_real.json");
if (!response.ok) {
    alert("Network response was not OK");
}
const json = await response.json();
const jsonScen = await response_scen1.json()
sct.loadConfig(json).then(() => {
    sol.split(";").forEach((triple) => {
        if (triple !== "") {
            let s = triple.split(",");
            // console.log(s[1])
            sct.addLocationManual(Math.round(s[0]), Math.round(s[1]), Math.round(s[2]), false);
        }
    });
    sct.totalScoreBar.updateValue(result)
    sct.transportCostBar.updateValue(transportCostVal)
    sct.palcementCostBar.updateValue(placementCostVal)
    sct.capCompletionBar.updateValue(100)
})

sct2.loadConfig(json).then(() => {
    sct2.addLocationManual(2232, 2356, 75, false);
    sct2.addLocationManual(1178, 1736, 25, false);

    sct2.totalScoreBar.updateValue(optimumValue)
    sct2.transportCostBar.updateValue(optimumValue - 1200)
    sct2.palcementCostBar.updateValue(1200)
    sct2.capCompletionBar.updateValue(100)
})

// sct3.loadConfig(jsonScen).then(() => {
//     // sct3.addLocationManual(1500, 100, 75, false);
//     sct3.addLocationManual(600, 850, 75, false);
//     sct3.addLocationManual(1400, 550, 25, false);
//     })

const bell = [];
const bell2 = [];
let x;
let total = 1;

// let kernel = [[4334.052725124827, 0], [4439.048218832005, 4.717958558173886e-06], ...
let kernel = [[4334.052725124827, 0], [4439.048218832005, 4.717958558173886e-06], [4544.043712539183, 9.003800077607901e-06], [4649.039206246361, 1.5806637021027877e-05], [4754.034699953539, 2.5989764682313653e-05], [4859.030193660717, 4.007917076571338e-05], [4964.0256873678945, 5.7457242619855036e-05], [5069.0211810750725, 7.63662138749293e-05], [5174.01667478225, 9.519843671641658e-05], [5279.012168489428, 0.00011343120246951249], [5384.007662196606, 0.00013096440866849487], [5489.003155903785, 0.00014719689463339587], [5593.998649610963, 0.000161255475642504], [5698.994143318141, 0.00017274678000856437], [5803.989637025319, 0.00018194870202643717], [5908.985130732497, 0.00018941978642218876], [6013.980624439675, 0.0001956433398795536], [6118.976118146853, 0.00020100865810067925], [6223.971611854031, 0.0002058951367355545], [6328.967105561209, 0.0002106290720885168], [6433.962599268387, 0.00021523444578062925], [6538.958092975565, 0.0002191152768638734], [6643.953586682743, 0.00022122927197565218], [6748.949080389921, 0.00022089806149864813], [6853.944574097099, 0.0002185054390037487], [6958.940067804277, 0.00021539521787688435], [7063.935561511455, 0.0002128848416659657], [7168.9310552186325, 0.00021104886278666094], [7273.9265489258105, 0.00020860342188837026], [7378.922042632988, 0.00020430055543945653], [7483.917536340166, 0.00019819897272163676], [7588.913030047344, 0.00019134387935173126], [7693.908523754522, 0.0001847131558843782], [7798.9040174617, 0.00017882430516896403], [7903.899511168878, 0.0001739026321552254], [8008.895004876056, 0.00016997166189749945], [8113.890498583234, 0.00016668623355816278], [8218.885992290412, 0.00016318514113650091], [8323.88148599759, 0.00015857110304061208], [8428.876979704768, 0.0001527934970172322], [8533.872473411946, 0.00014665313450477744], [8638.867967119124, 0.00014082713285994134], [8743.863460826302, 0.00013537801304206964], [8848.85895453348, 0.0001302394064608649], [8953.854448240658, 0.0001256649121507478], [9058.849941947836, 0.00012197452111817359], [9163.845435655014, 0.00011901713148084222], [9268.840929362192, 0.00011618472379685097], [9373.83642306937, 0.0001130779942591594], [9478.831916776548, 0.00010985711054466532], [9583.827410483726, 0.00010678442827485824], [9688.822904190904, 0.00010371397193994583], [9793.818397898081, 0.00010013390331293485], [9898.81389160526, 9.55356702149182e-05], [10003.809385312437, 8.980936416890233e-05], [10108.804879019617, 8.350983756914971e-05], [10213.800372726795, 7.771177649752196e-05], [10318.795866433973, 7.339812928685724e-05], [10423.791360141151, 7.084919714944567e-05], [10528.786853848329, 6.94789706521145e-05], [10633.782347555507, 6.822727785230495e-05], [10738.777841262685, 6.636843634949062e-05], [10843.773334969863, 6.40741256323555e-05], [10948.76882867704, 6.205058139704266e-05], [11053.764322384219, 6.071928520857302e-05], [11158.759816091397, 5.993245882147919e-05], [11263.755309798575, 5.924441934451788e-05], [11368.750803505753, 5.8200640469115146e-05], [11473.74629721293, 5.653051194440822e-05], [11578.741790920109, 5.4218255106464987e-05], [11683.737284627286, 5.1366512090910965e-05], [11788.732778334464, 4.811210294197649e-05], [11893.728272041642, 4.469609056730343e-05], [11998.72376574882, 4.1377998128607185e-05], [12103.719259455998, 3.8287934483605705e-05], [12208.714753163176, 3.551823410993893e-05], [12313.710246870356, 3.317532097090814e-05], [12418.705740577534, 3.123185105919797e-05], [12523.701234284712, 2.9599587669264606e-05], [12628.69672799189, 2.8324195312835937e-05], [12733.692221699068, 2.7335686316707816e-05], [12838.687715406246, 2.6139054698314493e-05], [12943.683209113424, 2.4210011855064602e-05], [13048.678702820602, 2.1611867235941243e-05], [13153.67419652778, 1.8955146487631982e-05], [13258.669690234958, 1.6877150811245014e-05], [13363.665183942136, 1.556217438577775e-05], [13468.660677649314, 1.458014797958527e-05], [13573.656171356492, 1.3369215061709388e-05], [13678.65166506367, 1.1971516898808252e-05], [13783.647158770847, 1.0915479492712985e-05], [13888.642652478025, 1.039352824484479e-05], [13993.638146185203, 1.0092665628021434e-05], [14098.633639892381, 9.734055175023762e-06], [14203.62913359956, 9.212688777298142e-06], [14308.624627306737, 8.39507878848178e-06], [14413.620121013915, 7.297327780757776e-06], [14518.615614721093, 6.223777107588392e-06], [14623.611108428271, 5.346657980779425e-06], [14728.606602135449, 4.4360137179290775e-06], [14833.602095842627, 3.2655967420878424e-06]];
const step_ = 104.99549370717796;
//104,99549370717796 4,717958558173886e-06

let threshold = null;
let thresholdY = null;
let [xFormer, yFormer] = [null, null];
kernel.forEach((point) => {
    let [x, y] = point;
    bell.push({x, y: y});
    total -= y * step_
    // if (total < threshold / 100)
    if (x > result) {
        if (xFormer <= result) {
            threshold = Math.floor(total * 100)
            thresholdY = y

            let interpolatedY = (y - yFormer) / (x - xFormer) * (result - xFormer) + yFormer
            bell2.push({x:result, y: interpolatedY});
            bell2.push({x: x, y: y});
            console.log(["interpolated", result, interpolatedY])
        }
        else {
            bell2.push({x, y: y});
        }
    }
    [xFormer, yFormer] = point

})


const optimumValue = 4377
const maxValue = 14850
const improvement = Math.round((result - optimumValue) / result * 100)
document.getElementById("resultTxt").innerHTML = `Your result is <font style="font-weight: bold">${result} ${VW_DOLLAR_SIGN}</font>.`

if (result == optimumValue) {
    threshold = 100;
    bell2.unshift({x: kernel[0][0], y: kernel[0][1]});
    document.getElementById("resultTxt2").innerHTML = `You found the <font style="color: rgb(54, 140, 235); font-weight: bold">optimal</font> of all possible solutions!`
    // document.getElementById("resultPerc").textContent = `-${improvement}%`
    document.getElementById("resultPerc").innerHTML = `smartDecisions algorithms can reliably solve this (and more) problems in seconds, everytime your premisses change.<br><br><br><br><br>`
} else {
    document.getElementById("resultTxt2").innerHTML = `You are better than <font style="color: rgb(54, 140, 235); font-weight: bold">${threshold}%</font> of all possible solutions!`
    // document.getElementById("resultPerc").textContent = `-${improvement}%`
    document.getElementById("resultPerc").innerHTML = `In the last ${100 - threshold}% lies a potential improvement of <font style="color: forestgreen; font-weight: bold">${improvement}%</font> in costs.<br><br>smartDecisions algorithms can squeeze out those last percents.<br><br><br><br><br>`
}

function initChart() {
    let delayed;
    const data = {
        datasets: [{
            type: 'line',
            data: bell,
            xAxisID: 'x',
            yAxisID: 'y',
            fill: false,
            tension: 0.4,
            radius: 0,
            borderColor: 'rgb(240, 240, 240)',
            backgroundColor: 'rgba(0,0,0,0.3)',
            animations: {
                y: {
                    duration: 1000,
                    delay: 100
                }
            },
        },
            {
                type: 'line',
                data: bell2,
                xAxisID: 'x',
                yAxisID: 'y',
                label: 'X',
                fill: true,
                tension: 0.4,
                radius: 0,
                backgroundColor: 'rgb(54, 140, 235)'//'rgba(0,0,200,0.6)',
            }]
    };
    const localChart = new Chart(document.getElementById('chartCanvas'), {
        type: 'scatter',
        data: data,
        options: {
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'linear',
                    display: true,
                    title: {display: true, text: "Cost of solution [" + VW_DOLLAR_SIGN + " ]", font: {
                            size: 13
                        }, color: "white"},
                    // title: "test",
                    // fontSize: 30,
                    grid: {
                        display: false
                    },
                    // display: false,
                    afterBuildTicks(scale) {
                        // scale.ticks = bell.map(p => ({value: p.x}))
                        //   .filter((tick, index) => index % 2 === 0);
                    },
                    ticks: {
                        maxRotation: 0,
                        // display: false
                    },
                    // min: optimumValue,
                    // max: maxValue
                },
                y: {
                    type: 'linear',
                    grid: {
                        display: false
                    },
                    display: true,
                    title: {
                        display: true, text: 'Frequency of solution [ % ]',
                        font: {
                            size: 13
                        },
                        color: "white"
                    },
                    ticks: {
                        // maxRotation: 0,
                        display: false
                    },

                }
            },
            // animation: {
            //     onComplete: () => {
            //         delayed = true;
            //     },
            //     // easing: 'linear',
            //     delay: (context) => {
            //         let delay = 0;
            //         if (context.type === 'data' && context.mode === 'default' && !delayed) {
            //             delay = context.dataIndex * 50 + context.datasetIndex * 200;
            //             let x = context.dataIndex;
            //             delay = 0; //(1 - Math.cos((x / step_ * Math.PI) / 2)) * Math.pow(context.dataIndex, 1.2) * 30          // console.log(context.dataIndex)
            //             delay += context.datasetIndex * 200;
            //             // console.log(delay)
            //         }
            //         return delay;
            //     },
            // },
            plugins: {
                annotation: {
                    annotations: {
                        label1: {
                            type: 'label',
                            xValue: 7000,
                            yValue: Math.max(...bell) / 2,
                            // backgroundColor: 'rgba(245,245,245)',
                            content: [`${threshold}%`],
                            color: "rgb(255, 255, 255)",
                            font: {
                                size: 24,
                                weight: "bold",
                                family: "AudiType"
                                // color: 'rgb(255, 255, 255)'
                            }
                        },
                        pentagon: {
                          type: 'polygon',
                          xValue: Math.round(result) ,
                          yValue: thresholdY + 0.00006,
                          sides: 3,
                          radius: 16,
                          backgroundColor: 'red',
                            rotation: 180,
                            borderWidth: 0
                        }
                    }
                },
                legend: {
                    display: false
                }
            }
        }
    })
    return localChart;
}

let chart = initChart();
// $("#carouselExampleCaptions").on('slide.bs.carousel', function (ev) {
//     var id = ev.relatedTarget.id;
//     if (id == 0) {
//         chart?.destroy();
//         chart = initChart();
//     }
// });
