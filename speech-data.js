// Shared Piper phoneme IDs and integrity-checked speech resources.
const speechFiles={
  "ar": [
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/ar/ar_JO/kareem/medium/ar_JO-kareem-medium.onnx",
    "9e95cab07b679da603bba17c4dec7ab3111320571964ee95c0379603c086491e"
  ],
  "en": [
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx",
    "10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195"
  ],
  "engine": [
    "https://cdn.jsdelivr.net/npm/@echogarden/espeak-ng-emscripten@0.3.5/espeak-ng.js",
    "3502d997af2640e54518a06845776c8507bfeebd8ff75f80176370e35de9896b"
  ],
  "dictionary": [
    "https://cdn.jsdelivr.net/npm/@echogarden/espeak-ng-emscripten@0.3.5/espeak-ng.data",
    "f7f8eff5685c709db9dae81e88a0e0556867d60514f7308ae99e0579369397b5"
  ],
  "ort": [
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.wasm.min.js",
    "e66568724f8848e57cc2a56e4bea3a5b86ce3ff81b2da11eac8ed7ab02b27bd4"
  ],
  "module": [
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort-wasm-simd-threaded.mjs",
    "745eb7c0ce6f18a6aa521971b2877babc7ffb27eecb58ab3bc6e5ef4692672e8"
  ],
  "wasm": [
    "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort-wasm-simd-threaded.wasm",
    "207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea"
  ],
  "kokoro": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx",
    "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478"
  ],
  "arFemale": [
    "https://huggingface.co/vadimbelsky/arabic-emirati-female-piper/resolve/main/arabic-emirati-female-model.onnx",
    "1578a9b27d01a0626227225b148179628b770607dd61bdbbc41865bd399106b1"
  ],
  "kuromoji": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/build/kuromoji.js",
    "ab0ac10f1c4a9b5e246e63e57b04ba14d3a6148cd7e8d62cb97a960d4f85a3e6"
  ],
  "pinyin": [
    "https://cdn.jsdelivr.net/npm/pinyin-pro@3.29.5/dist/index.js",
    "a488173470768ace074c3c4fffbb880e83523b3aa9598a8147c930e7f2d5c7dc"
  ],
  "bf_emma": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/bf_emma.bin",
    "669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73"
  ],
  "bf_isabella": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/bf_isabella.bin",
    "3754352c4aaa46d17f27654ab7518d65b62ad6163a0f55a5f4330c2da2c4e94f"
  ],
  "bm_george": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/bm_george.bin",
    "c4b235a4c1f2cd3b939fed08b899ce9385638b763f7b73a59616c4fc9bd6c9bc"
  ],
  "bm_fable": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/bm_fable.bin",
    "f889083196807b4adb15e9204252165f503b8d33d3982e681c52443c49d798f1"
  ],
  "jf_alpha": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/jf_alpha.bin",
    "56b479360aad9f367aeb8cef908f9201cf48b4555e488c5f4590c9dfcd978bb6"
  ],
  "jf_tebukuro": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/jf_tebukuro.bin",
    "29c6c0561b4288d59639677bebe7533c919743d5ea68d0d2ae992644beea6696"
  ],
  "jm_kumo": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/jm_kumo.bin",
    "09e959d239724c734d65661f06f14cdabcddfd476bfaaad905a937099ae9e64f"
  ],
  "zf_xiaobei": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/zf_xiaobei.bin",
    "5dde6e1c9c4f12c8b327bc29c0cee361a23b52b952c04636858ba637ec66e640"
  ],
  "zf_xiaoxiao": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/zf_xiaoxiao.bin",
    "03adb5d5e3ddd88b047954e974e651cb0a4b524c985057e5d872e962c7be1169"
  ],
  "zm_yunjian": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/zm_yunjian.bin",
    "de48a00bdbf3649f07162269a2b6e0513604389bfac8a2e6c75cb34b323ad6fa"
  ],
  "zm_yunxi": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/zm_yunxi.bin",
    "7243892fb4e560d47014090ddf010f8b8b790f3c6b029ff82b2ac06aa4e27c8b"
  ],
  "jp_base": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/base.dat.gz",
    "0803327762e1c93ca731e4319ab8343340f2806bb84941207782cde9d2d5a8eb"
  ],
  "jp_cc": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/cc.dat.gz",
    "02b7631be0d4de3a1a75cd9f9cc51536e4f94c9e6b389b813e06ba0f6e7de765"
  ],
  "jp_check": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/check.dat.gz",
    "193ae0035fff6fe812b58d9ee730e7a7d7ee601d918481ce51075c58114f6cc9"
  ],
  "jp_tid": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/tid.dat.gz",
    "d43d831cb6fb0f0a411739cd287a6d5e998e121a8daca614df14a81a0dcac586"
  ],
  "jp_tid_map": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/tid_map.dat.gz",
    "33efd5ffd87a70f669add093fa39dee44341d58f940844ef107c8fd98bb795b2"
  ],
  "jp_tid_pos": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/tid_pos.dat.gz",
    "60dbfc99a6ab993f30c5dab648bec6ad7f9aaefa5c14e1843837d95e509f8895"
  ],
  "jp_unk": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk.dat.gz",
    "f7f991cdeb9bfd3e9c0e4577cc50ee0815a11c508cccd444a9d3ab3c81521100"
  ],
  "jp_unk_char": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk_char.dat.gz",
    "9a8e86fd9aff32d323fbb59f5a7006f05927a11f8173c90712cc56293aeb3225"
  ],
  "jp_unk_compat": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk_compat.dat.gz",
    "50f60aa29bc2e86c2903ab8c825bb6fa604d2b294d96941c1d3924259791899d"
  ],
  "jp_unk_invoke": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk_invoke.dat.gz",
    "6b210889548457c3006913afd12c8b525562255f2709e404604be9614a25e94c"
  ],
  "jp_unk_map": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk_map.dat.gz",
    "6df12460e5477230bb6fd9641def918b699fc0a8868016b6c9f794488630509b"
  ],
  "jp_unk_pos": [
    "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/unk_pos.dat.gz",
    "5b183a29f281acc7e0542beca47b83f7985047c0a2d27e78a66f32276be5ad11"
  ],
  "urMale": [
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/ur/ur_PK/fasih/medium/ur_PK-fasih-medium.onnx",
    "dd90575d8729222b1a90b3fc7137118588f7e3c89c41e4b88dfc8e4194313522"
  ],
  "urFemale": [
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/ur/ur_PK/aegis_female/medium/ur_PK-aegis_female-medium.onnx",
    "3ec306035cfd0bbc22342fee5890450708a16dd231809522731678aa583c961f"
  ],
  "hf_alpha": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/hf_alpha.bin",
    "040be6a4425411cc01fda5fd06693c76bfa78572632852bc8cda9c99232ffb56"
  ],
  "hf_beta": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/hf_beta.bin",
    "cd83ae0bb9b2e4e4fb92b4973bd8d1822ca0036d3c498bf4fc89aa8e33917cc7"
  ],
  "hm_omega": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/hm_omega.bin",
    "b02d9222d9ed00ce26b302173a862c2c93f96cc40b5c422b8d14910b9ff34137"
  ],
  "hm_psi": [
    "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/hm_psi.bin",
    "644daf88ba8aeb7bd08950bbdcd4453bb280864e49dc4df93fabc6be32e03f37"
  ]
};
const speechIds={" ": [3], "!": [4], "\"": [150], "#": [149], "$": [2], "'": [5], "(": [6], ")": [7], ",": [8], "-": [9], ".": [10], "0": [130], "1": [131], "2": [132], "3": [133], "4": [134], "5": [135], "6": [136], "7": [137], "8": [138], "9": [139], ":": [11], ";": [12], "?": [13], "X": [156], "^": [1], "_": [0], "a": [14], "b": [15], "c": [16], "d": [17], "e": [18], "f": [19], "g": [154], "h": [20], "i": [21], "j": [22], "k": [23], "l": [24], "m": [25], "n": [26], "o": [27], "p": [28], "q": [29], "r": [30], "s": [31], "t": [32], "u": [33], "v": [34], "w": [35], "x": [36], "y": [37], "z": [38], "\u00e6": [39], "\u00e7": [40], "\u00f0": [41], "\u00f8": [42], "\u0127": [43], "\u014b": [44], "\u0153": [45], "\u01c0": [46], "\u01c1": [47], "\u01c2": [48], "\u01c3": [49], "\u0250": [50], "\u0251": [51], "\u0252": [52], "\u0253": [53], "\u0254": [54], "\u0255": [55], "\u0256": [56], "\u0257": [57], "\u0258": [58], "\u0259": [59], "\u025a": [60], "\u025b": [61], "\u025c": [62], "\u025e": [63], "\u025f": [64], "\u0260": [65], "\u0261": [66], "\u0262": [67], "\u0263": [68], "\u0264": [69], "\u0265": [70], "\u0266": [71], "\u0267": [72], "\u0268": [73], "\u026a": [74], "\u026b": [75], "\u026c": [76], "\u026d": [77], "\u026e": [78], "\u026f": [79], "\u0270": [80], "\u0271": [81], "\u0272": [82], "\u0273": [83], "\u0274": [84], "\u0275": [85], "\u0276": [86], "\u0278": [87], "\u0279": [88], "\u027a": [89], "\u027b": [90], "\u027d": [91], "\u027e": [92], "\u0280": [93], "\u0281": [94], "\u0282": [95], "\u0283": [96], "\u0284": [97], "\u0288": [98], "\u0289": [99], "\u028a": [100], "\u028b": [101], "\u028c": [102], "\u028d": [103], "\u028e": [104], "\u028f": [105], "\u0290": [106], "\u0291": [107], "\u0292": [108], "\u0294": [109], "\u0295": [110], "\u0298": [111], "\u0299": [112], "\u029b": [113], "\u029c": [114], "\u029d": [115], "\u029f": [116], "\u02a1": [117], "\u02a2": [118], "\u02a6": [155], "\u02b0": [145], "\u02b2": [119], "\u02c8": [120], "\u02cc": [121], "\u02d0": [122], "\u02d1": [123], "\u02de": [124], "\u02e4": [146], "\u0303": [141], "\u030a": [158], "\u031d": [157], "\u0327": [140], "\u0329": [144], "\u032a": [142], "\u032f": [143], "\u033a": [152], "\u033b": [153], "\u03b2": [125], "\u03b5": [147], "\u03b8": [126], "\u03c7": [127], "\u1d7b": [128], "\u2191": [151], "\u2193": [148], "\u2c71": [129]};
const kokoroIds={"$": 0, ";": 1, ":": 2, ",": 3, ".": 4, "!": 5, "?": 6, "\u2014": 9, "\u2026": 10, "\"": 11, "(": 12, ")": 13, "\u201c": 14, "\u201d": 15, " ": 16, "\u0303": 17, "\u02a3": 18, "\u02a5": 19, "\u02a6": 20, "\u02a8": 21, "\u1d5d": 22, "\uab67": 23, "A": 24, "I": 25, "O": 31, "Q": 33, "S": 35, "T": 36, "W": 39, "Y": 41, "\u1d4a": 42, "a": 43, "b": 44, "c": 45, "d": 46, "e": 47, "f": 48, "h": 50, "i": 51, "j": 52, "k": 53, "l": 54, "m": 55, "n": 56, "o": 57, "p": 58, "q": 59, "r": 60, "s": 61, "t": 62, "u": 63, "v": 64, "w": 65, "x": 66, "y": 67, "z": 68, "\u0251": 69, "\u0250": 70, "\u0252": 71, "\u00e6": 72, "\u03b2": 75, "\u0254": 76, "\u0255": 77, "\u00e7": 78, "\u0256": 80, "\u00f0": 81, "\u02a4": 82, "\u0259": 83, "\u025a": 85, "\u025b": 86, "\u025c": 87, "\u025f": 90, "\u0261": 92, "\u0265": 99, "\u0268": 101, "\u026a": 102, "\u029d": 103, "\u026f": 110, "\u0270": 111, "\u014b": 112, "\u0273": 113, "\u0272": 114, "\u0274": 115, "\u00f8": 116, "\u0278": 118, "\u03b8": 119, "\u0153": 120, "\u0279": 123, "\u027e": 125, "\u027b": 126, "\u0281": 128, "\u027d": 129, "\u0282": 130, "\u0283": 131, "\u0288": 132, "\u02a7": 133, "\u028a": 135, "\u028b": 136, "\u028c": 138, "\u0263": 139, "\u0264": 140, "\u03c7": 142, "\u028e": 143, "\u0292": 147, "\u0294": 148, "\u02c8": 156, "\u02cc": 157, "\u02d0": 158, "\u02b0": 162, "\u02b2": 164, "\u2193": 169, "\u2192": 171, "\u2197": 172, "\u2198": 173, "\u1d7b": 177};
