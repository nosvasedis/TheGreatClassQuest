// ui/quietDragonLayers.mjs — written by tools/quiet-dragon-art/render.mjs; do not edit by hand.
// Where each picture sits in the dragon's frame (1600×1280): left, top, width, height in percent.
export const FRAME_RATIO = '1600 / 1280';
export const PLACES = {
    "pile-moon": [-10.5, 51.25, 122.813, 48.75],
    "pile-gold": [-10.5, 51.25, 122.813, 48.75],
    "sleep-far-wing": [48, 31.172, 32.875, 23.203],
    "sleep-body": [21.313, 41.641, 68.813, 44.922],
    "sleep-tail": [32, 79.531, 10.188, 5.391],
    "sleep-wing": [42.375, 40.938, 43.125, 30.703],
    "sleep-head": [6.5, 43.984, 31.063, 38.125],
    "sleep-peek": [6.5, 43.984, 31.063, 38.125],
    "awake-far-wing": [5.125, 10.469, 40, 41.094],
    "awake-body": [15.937, 25.703, 74.125, 60.859],
    "awake-wing": [49.125, 11.406, 48.25, 40.625],
    "awake-head": [12.812, 8.828, 30.188, 41.641],
    "awake-stern": [12.812, 8.828, 30.188, 33.125],
    "pleased-far-wing": [46, 22.734, 36, 28.75],
    "pleased-body": [13.438, 40.391, 76.688, 46.172],
    "pleased-wing": [46.313, 29.453, 43.938, 35.703],
    "pleased-head": [11.25, 22.344, 28.25, 38.594],
    "pleased-blink": [11.25, 22.344, 28.25, 38.594],
    "treasure-1": [3.875, 82.891, 16.938, 15.859],
    "treasure-2": [93.75, 75.547, 9.25, 8.125],
    "treasure-3": [35.625, 82.5, 9.063, 14.688],
    "treasure-4": [22, 90.938, 9, 8.828],
    "treasure-5": [81, 72.578, 17.438, 21.172],
    "treasure-6": [67.688, 88.984, 10.438, 11.016],
    "treasure-7": [-1.75, 66.094, 12.813, 12.5],
    "treasure-8": [51.125, 87.734, 11.063, 12.266]
};
// Joints and nostrils of each pose, in percent of the same frame.
export const ANCHORS = {
    "sleep": {
        "shoulder": [
            46.43,
            50.93
        ],
        "farShoulder": [
            50,
            47.43
        ],
        "neck": [
            24.68,
            65.56
        ],
        "nose": [
            8.52,
            73.98
        ],
        "mouth": [
            12.41,
            77.48
        ],
        "tail": [
            41.79,
            82.71
        ]
    },
    "awake": {
        "shoulder": [
            48.97,
            45.91
        ],
        "farShoulder": [
            43.1,
            43.68
        ],
        "neck": [
            28.51,
            29.75
        ],
        "nose": [
            16.16,
            31.03
        ],
        "mouth": [
            18.59,
            36.7
        ],
        "tail": [
            42.01,
            82.73
        ]
    },
    "pleased": {
        "shoulder": [
            47.43,
            49.18
        ],
        "farShoulder": [
            48.08,
            46.49
        ],
        "neck": [
            26.43,
            44.85
        ],
        "nose": [
            14.26,
            51.95
        ],
        "mouth": [
            17.62,
            56.05
        ],
        "tail": [
            41.8,
            82.71
        ]
    }
};
