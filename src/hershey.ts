// Public-domain Roman Simplex strokes by A. V. Hershey at the U.S. National Bureau of Standards (NBS SP 424).
// James Hurt of Cognition, Inc. developed the encoding used by the rowmans.jhf distribution.
// Cognition, Inc., 900 Technology Park Drive, Billerica, MA 01821.
// https://github.com/kamalmostafa/hershey-fonts/blob/master/hershey-fonts/rowmans.jhf
// The middle dot raises the period to mid-height. The em dash extends the hyphen.

type Point = readonly [x: number, y: number];

export interface Glyph {
  left: number;
  right: number;
  strokes: readonly (readonly Point[])[];
}

// Pairs encode offsets from R. The first pair gives the bearings and " R" lifts the pen.
const ROMAN_SIMPLEX = {
  " ": "JZ",
  "!": "MWRFRT RRYQZR[SZRY",
  "\"": "JZNFNM RVFVM",
  "#": "H]SBLb RYBRb RLOZO RKUYU",
  "$": "H\\PBP_ RTBT_ RYIWGTFPFMGKIKKLMMNOOUQWRXSYUYXWZT[P[MZKX",
  "%": "F^[FI[ RNFPHPJOLMMKMIKIIJGLFNFPGSHVHYG[F RWTUUTWTYV[X[ZZ[X[VYTWT",
  "&": "E_\\O\\N[MZMYNXPVUTXRZP[L[JZIYHWHUISJRQNRMSKSIRGPFNGMIMKNNPQUXWZY[[[\\Z\\Y",
  "'": "MWRHQGRFSGSIRKQL",
  "(": "KYVBTDRGPKOPOTPYR]T`Vb",
  ")": "KYNBPDRGTKUPUTTYR]P`Nb",
  "*": "JZRFRR RMIWO RWIMO",
  "+": "E_RIR[ RIR[R",
  ",": "MWSZR[QZRYSZS\\R^Q_",
  "-": "E_IR[R",
  ".": "MWRYQZR[SZRY",
  "/": "G][BIb",
  "0": "H\\QFNGLJKOKRLWNZQ[S[VZXWYRYOXJVGSFQF",
  "1": "H\\NJPISFS[",
  "2": "H\\LKLJMHNGPFTFVGWHXJXLWNUQK[Y[",
  "3": "H\\MFXFRNUNWOXPYSYUXXVZS[P[MZLYKW",
  "4": "H\\UFKTZT RUFU[",
  "5": "H\\WFMFLOMNPMSMVNXPYSYUXXVZS[P[MZLYKW",
  "6": "H\\XIWGTFRFOGMJLOLTMXOZR[S[VZXXYUYTXQVOSNRNOOMQLT",
  "7": "H\\YFO[ RKFYF",
  "8": "H\\PFMGLILKMMONSOVPXRYTYWXYWZT[P[MZLYKWKTLRNPQOUNWMXKXIWGTFPF",
  "9": "H\\XMWPURRSQSNRLPKMKLLINGQFRFUGWIXMXRWWUZR[P[MZLX",
  ":": "MWRMQNROSNRM RRYQZR[SZRY",
  ";": "MWRMQNROSNRM RSZR[QZRYSZS\\R^Q_",
  "<": "F^ZIJRZ[",
  "=": "E_IO[O RIU[U",
  ">": "F^JIZRJ[",
  "?": "I[LKLJMHNGPFTFVGWHXJXLWNVORQRT RRYQZR[SZRY",
  "@": "E`WNVLTKQKOLNMMPMSNUPVSVUUVS RQKOMNPNSOUPV RWKVSVUXVZV\\T]Q]O\\L[JYHWGTFQFNGLHJJILHOHRIUJWLYNZQ[T[WZYYZX RXKWSWUXV",
  "A": "I[RFJ[ RRFZ[ RMTWT",
  "B": "G\\KFK[ RKFTFWGXHYJYLXNWOTP RKPTPWQXRYTYWXYWZT[K[",
  "C": "H]ZKYIWGUFQFOGMILKKNKSLVMXOZQ[U[WZYXZV",
  "D": "G\\KFK[ RKFRFUGWIXKYNYSXVWXUZR[K[",
  "E": "H[LFL[ RLFYF RLPTP RL[Y[",
  "F": "HZLFL[ RLFYF RLPTP",
  "G": "H]ZKYIWGUFQFOGMILKKNKSLVMXOZQ[U[WZYXZVZS RUSZS",
  "H": "G]KFK[ RYFY[ RKPYP",
  "I": "NVRFR[",
  "J": "JZVFVVUYTZR[P[NZMYLVLT",
  "K": "G\\KFK[ RYFKT RPOY[",
  "L": "HYLFL[ RL[X[",
  "M": "F^JFJ[ RJFR[ RZFR[ RZFZ[",
  "N": "G]KFK[ RKFY[ RYFY[",
  "O": "G]PFNGLIKKJNJSKVLXNZP[T[VZXXYVZSZNYKXIVGTFPF",
  "P": "G\\KFK[ RKFTFWGXHYJYMXOWPTQKQ",
  "Q": "G]PFNGLIKKJNJSKVLXNZP[T[VZXXYVZSZNYKXIVGTFPF RSWY]",
  "R": "G\\KFK[ RKFTFWGXHYJYLXNWOTPKP RRPY[",
  "S": "H\\YIWGTFPFMGKIKKLMMNOOUQWRXSYUYXWZT[P[MZKX",
  "T": "JZRFR[ RKFYF",
  "U": "G]KFKULXNZQ[S[VZXXYUYF",
  "V": "I[JFR[ RZFR[",
  "W": "F^HFM[ RRFM[ RRFW[ R\\FW[",
  "X": "H\\KFY[ RYFK[",
  "Y": "I[JFRPR[ RZFRP",
  "Z": "H\\YFK[ RKFYF RK[Y[",
  "[": "KYOBOb RPBPb ROBVB RObVb",
  "\\": "KYKFY^",
  "]": "KYTBTb RUBUb RNBUB RNbUb",
  "^": "JZPLRITL RMORJWO RRJR[",
  "_": "JZJ]Z]",
  "`": "MWSFRGQIQKRLSKRJ",
  "a": "I\\XMX[ RXPVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "b": "H[LFL[ RLPNNPMSMUNWPXSXUWXUZS[P[NZLX",
  "c": "I[XPVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "d": "I\\XFX[ RXPVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "e": "I[LSXSXQWOVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "f": "MYWFUFSGRJR[ ROMVM",
  "g": "I\\XMX]W`VaTbQbOa RXPVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "h": "I\\MFM[ RMQPNRMUMWNXQX[",
  "i": "NVQFRGSFREQF RRMR[",
  "j": "MWRFSGTFSERF RSMS^RaPbNb",
  "k": "IZMFM[ RWMMW RQSX[",
  "l": "NVRFR[",
  "m": "CaGMG[ RGQJNLMOMQNRQR[ RRQUNWMZM\\N]Q][",
  "n": "I\\MMM[ RMQPNRMUMWNXQX[",
  "o": "I\\QMONMPLSLUMXOZQ[T[VZXXYUYSXPVNTMQM",
  "p": "H[LMLb RLPNNPMSMUNWPXSXUWXUZS[P[NZLX",
  "q": "I\\XMXb RXPVNTMQMONMPLSLUMXOZQ[T[VZXX",
  "r": "KXOMO[ ROSPPRNTMWM",
  "s": "J[XPWNTMQMNNMPNRPSUTWUXWXXWZT[Q[NZMX",
  "t": "MYRFRWSZU[W[ ROMVM",
  "u": "I\\MMMWNZP[S[UZXW RXMX[",
  "v": "JZLMR[ RXMR[",
  "w": "G]JMN[ RRMN[ RRMV[ RZMV[",
  "x": "J[MMX[ RXMM[",
  "y": "JZLMR[ RXMR[P_NaLbKb",
  "z": "J[XMM[ RMMXM RM[X[",
  "{": "KYTBRCQDPFPHQJRKSMSOQQ RRCQEQGRISJTLTNSPORSTTVTXSZR[Q]Q_Ra RQSSUSWRYQZP\\P^Q`RaTb",
  "|": "NVRBRb",
  "}": "KYPBRCSDTFTHSJRKQMQOSQ RRCSESGRIQJPLPNQPURQTPVPXQZR[S]S_Ra RSSQUQWRYSZT\\T^S`RaPb",
  "~": "F^IUISJPLONOPPTSVTXTZS[Q RISJQLPNPPQTTVUXUZT[Q[O",
  "·": "MWRPQQRRSQRP",
  "—": "D`FR^R",
};

const ORIGIN = "R".charCodeAt(0);
const BASELINE = "[".charCodeAt(0);

function decode(record: string): Glyph {
  const strokes: Point[][] = [];
  let stroke: Point[] = [];
  for (let i = 2; i < record.length; i += 2) {
    if (record[i] === " ") {
      strokes.push(stroke);
      stroke = [];
    } else {
      stroke.push([record.charCodeAt(i) - ORIGIN, record.charCodeAt(i + 1) - BASELINE]);
    }
  }
  if (stroke.length) {
    strokes.push(stroke);
  }
  return {
    left: record.charCodeAt(0) - ORIGIN,
    right: record.charCodeAt(1) - ORIGIN,
    strokes,
  };
}

export const HERSHEY: ReadonlyMap<string, Glyph> = new Map(
  Object.entries(ROMAN_SIMPLEX).map(([ch, record]) => [ch, decode(record)]),
);
