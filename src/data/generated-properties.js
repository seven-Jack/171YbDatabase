// GENERATED from data/properties.json by scripts/properties-data.cjs. Do not edit.
// Reference records retain evidence and applicability boundaries.
export const propertiesData = {
  "schemaVersion": 1,
  "propertiesVersion": "2026.12.20.1",
  "reviewedAt": "2026-12-20",
  "definition": "物性参考记录必须同时保存数值、量的类型、适用态、条件、证据类型、来源和使用边界；未知量保持 null，不以零或标度估算补位。",
  "sources": [
    {
      "id": "porsev-1999-pra",
      "title": "Electric-dipole amplitudes, lifetimes, and polarizabilities of the low-lying levels of atomic ytterbium",
      "doi": "10.1103/PhysRevA.60.2781",
      "url": "https://arxiv.org/abs/physics/9903004",
      "locations": [
        "Table III, arXiv PDF p.11; static scalar and tensor polarizabilities"
      ]
    },
    {
      "id": "kroeze-2026-arxiv",
      "title": "¹⁷¹Yb Reference Data",
      "doi": "10.48550/arXiv.2509.04416",
      "url": "https://arxiv.org/abs/2509.04416v2",
      "locations": [
        "Section 5, PDF pp.10–17; polarizability definitions and interpretation",
        "Table 7, PDF/printed p.23; magic wavelengths and ¹S₀ model polarizability"
      ]
    },
    {
      "id": "peper-2025-prx",
      "title": "Spectroscopy and Modeling of ¹⁷¹Yb Rydberg States for High-Fidelity Two-Qubit Gates",
      "doi": "10.1103/PhysRevX.15.011009",
      "url": "https://doi.org/10.1103/PhysRevX.15.011009",
      "locations": [
        "Section IV and Fig. 6, published PDF p.8; pair-shift benchmark and conditional C₆ anchor"
      ]
    }
  ],
  "staticPolarizabilities": [
    {
      "id": "static-6s2-1s0",
      "stateId": "yb171-6s2-1s0",
      "stateLabel": "6s² ¹S₀",
      "alpha0": {
        "value": 118,
        "uncertainty": 45,
        "unit": "a.u."
      },
      "alpha2": {
        "value": null,
        "uncertainty": null,
        "unit": "a.u.",
        "missingReason": "J = 0，张量项不适用"
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "电子 J 级结果；未指定同位素、F 或 mF"
      ],
      "boundary": "CI+MBPT 理论参考值，不是 ¹⁷¹Yb 逐超精细态直接测量。"
    },
    {
      "id": "static-6s6p-3p0",
      "stateId": "yb171-6s6p-3p0",
      "stateLabel": "6s6p ³P₀",
      "alpha0": {
        "value": 252,
        "uncertainty": 25,
        "unit": "a.u."
      },
      "alpha2": {
        "value": null,
        "uncertainty": null,
        "unit": "a.u.",
        "missingReason": "J = 0，张量项不适用"
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "电子 J 级结果；未指定同位素、F 或 mF"
      ],
      "boundary": "CI+MBPT 理论参考值，不是 ¹⁷¹Yb 逐超精细态直接测量。"
    },
    {
      "id": "static-6s6p-3p1",
      "stateId": "yb171-6s6p-3p1",
      "stateLabel": "6s6p ³P₁",
      "alpha0": {
        "value": 278,
        "uncertainty": 15,
        "unit": "a.u."
      },
      "alpha2": {
        "value": 24.3,
        "uncertainty": 1.5,
        "unit": "a.u."
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "α₀ 为标量、α₂ 为电子张量分量",
        "未指定同位素、F 或 mF"
      ],
      "boundary": "CI+MBPT 理论参考值；使用到具体 ¹⁷¹Yb |F,mF⟩ 时仍需角动量和偏振换算。"
    },
    {
      "id": "static-6s6p-3p2",
      "stateId": "yb171-6s6p-3p2",
      "stateLabel": "6s6p ³P₂",
      "alpha0": {
        "value": 383,
        "uncertainty": 32,
        "unit": "a.u."
      },
      "alpha2": {
        "value": -76,
        "uncertainty": 6,
        "unit": "a.u."
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "α₀ 为标量、α₂ 为电子张量分量",
        "未指定同位素、F 或 mF"
      ],
      "boundary": "CI+MBPT 理论参考值；使用到具体 ¹⁷¹Yb |F,mF⟩ 时仍需角动量和偏振换算。"
    },
    {
      "id": "static-6s5d-3d1",
      "stateId": "yb171-6s5d-3d1",
      "stateLabel": "6s5d ³D₁",
      "alpha0": {
        "value": 47,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "原表未给出不确定度；不能解释为零"
      },
      "alpha2": {
        "value": 22,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "原表未给出不确定度；不能解释为零"
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "α₀ 为标量、α₂ 为电子张量分量",
        "未指定同位素、F 或 mF"
      ],
      "boundary": "原作者提示无误差表项可能仅为数量级估计；本站不补写数值不确定度。"
    },
    {
      "id": "static-6s6p-1p1",
      "stateId": "yb171-6s6p-1p1",
      "stateLabel": "6s6p ¹P₁",
      "alpha0": {
        "value": 501,
        "uncertainty": 200,
        "unit": "a.u."
      },
      "alpha2": {
        "value": -118,
        "uncertainty": 60,
        "unit": "a.u."
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "α₀ 为标量、α₂ 为电子张量分量",
        "未指定同位素、F 或 mF"
      ],
      "boundary": "CI+MBPT 理论参考值；较大的理论不确定度按原表保留。"
    },
    {
      "id": "static-6s7s-3s1",
      "stateId": "yb171-6s7s-3s1",
      "stateLabel": "6s7s ³S₁",
      "alpha0": {
        "value": 2030,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "原表未给出不确定度；不能解释为零"
      },
      "alpha2": {
        "value": 0.8,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "原表未给出不确定度；不能解释为零"
      },
      "evidenceKind": "theory",
      "reviewStatus": "reference-only",
      "sourceIds": [
        "porsev-1999-pra"
      ],
      "sourceLocator": "Porsev et al. (1999), Table III, arXiv PDF p.11",
      "conditions": [
        "静态极化率 α(0)",
        "α₀ 为标量、α₂ 为电子张量分量",
        "低能 6s7s 态；不是高 n 里德堡态"
      ],
      "boundary": "原作者提示无误差表项可能仅为数量级估计；不得将此值外推到 65S。"
    }
  ],
  "magicWavelengths": [
    {
      "id": "magic-clock-459",
      "transitionLabel": "¹S₀ ↔ ³P₀",
      "state": "¹⁷¹Yb；任意偏振角",
      "specialType": "magic",
      "wavelength": {
        "value": 459.596,
        "uncertainty": 0.0005,
        "unit": "nm",
        "approximate": false
      },
      "frequency": {
        "value": 652.2956,
        "uncertainty": 0.0007,
        "unit": "THz",
        "approximate": false
      },
      "alpha1S0": {
        "value": 469,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "半经验模型值；原表未给出不确定度"
      },
      "polarizationAngle": {
        "value": null,
        "uncertainty": null,
        "unit": "deg",
        "label": "任意角"
      },
      "evidenceKind": "compilation-of-measurements",
      "reviewStatus": "reference-compilation",
      "sourceIds": [
        "kroeze-2026-arxiv"
      ],
      "sourceLocator": "Kroeze et al. (2026), Table 7 row 3, PDF/printed p.23",
      "conditions": [
        "真空波长",
        "¹S₀ 极化率来自汇编采用的半经验模型"
      ],
      "boundary": "波长是测量汇编值；末列 469 a.u. 始终属于 ¹S₀，不能解释为 ³P₀ 的独立测量。"
    },
    {
      "id": "triple-magic-759",
      "transitionLabel": "¹S₀ ↔ ³P₀ ↔ ³P₁",
      "state": "¹⁷¹Yb；³P₁ F=3/2, mF=−1/2",
      "specialType": "triple-magic",
      "wavelength": {
        "value": 759.3560633,
        "uncertainty": 0.0000031,
        "unit": "nm",
        "approximate": false
      },
      "frequency": {
        "value": 394.7982672,
        "uncertainty": 0.0000016,
        "unit": "THz",
        "approximate": false
      },
      "alpha1S0": {
        "value": 188,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "半经验模型值；原表未给出不确定度"
      },
      "polarizationAngle": {
        "value": 17,
        "uncertainty": null,
        "unit": "deg",
        "label": "约 17°"
      },
      "evidenceKind": "compilation-of-measurements",
      "reviewStatus": "reference-compilation",
      "sourceIds": [
        "kroeze-2026-arxiv"
      ],
      "sourceLocator": "Kroeze et al. (2026), Table 7 row 5, PDF/printed p.23",
      "conditions": [
        "真空波长",
        "约 17° 仅适用于包含 ³P₁ 的 triple-magic 条件",
        "Birge ratio = 4.3"
      ],
      "boundary": "汇编平均混合 operational 与 E1 magic 测量；¹S₀↔³P₀ 本身对该角度不敏感，188 a.u. 是 ¹S₀ 模型值。"
    },
    {
      "id": "magic-intercombination-486",
      "transitionLabel": "¹S₀ ↔ ³P₁",
      "state": "¹⁷¹Yb；³P₁ F=3/2, mF=±1/2",
      "specialType": "magic",
      "wavelength": {
        "value": 486.78,
        "uncertainty": 0.01,
        "unit": "nm",
        "approximate": false
      },
      "frequency": {
        "value": 615.868,
        "uncertainty": 0.013,
        "unit": "THz",
        "approximate": false
      },
      "alpha1S0": {
        "value": 370,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "半经验模型值；原表未给出不确定度"
      },
      "polarizationAngle": {
        "value": null,
        "uncertainty": null,
        "unit": "deg",
        "label": "未报告"
      },
      "evidenceKind": "compilation-of-measurements",
      "reviewStatus": "reference-compilation",
      "sourceIds": [
        "kroeze-2026-arxiv"
      ],
      "sourceLocator": "Kroeze et al. (2026), Table 7 row 6, PDF/printed p.23",
      "conditions": [
        "真空波长",
        "偏振相对量子化轴角度未报告"
      ],
      "boundary": "适用性依赖 F、mF 和偏振；370 a.u. 是 ¹S₀ 半经验模型值，不是 ³P₁ 的独立测量。"
    },
    {
      "id": "operational-magic-1036",
      "transitionLabel": "¹S₀ ↔ ³P₁",
      "state": "¹⁷¹Yb；³P₁ F=3/2, mF=±1/2",
      "specialType": "operational-magic",
      "wavelength": {
        "value": 1036.13,
        "uncertainty": 0.01,
        "unit": "nm",
        "approximate": false
      },
      "frequency": {
        "value": 289.3387,
        "uncertainty": 0.0028,
        "unit": "THz",
        "approximate": false
      },
      "alpha1S0": {
        "value": 162,
        "uncertainty": null,
        "unit": "a.u.",
        "uncertaintyNote": "半经验模型值；原表未给出不确定度"
      },
      "polarizationAngle": {
        "value": null,
        "uncertainty": null,
        "unit": "deg",
        "label": "未报告"
      },
      "evidenceKind": "compilation-of-measurements",
      "reviewStatus": "reference-compilation",
      "sourceIds": [
        "kroeze-2026-arxiv"
      ],
      "sourceLocator": "Kroeze et al. (2026), Table 7 row 7, PDF/printed p.23",
      "conditions": [
        "真空波长",
        "operational magic 条件",
        "对残余宽带激光成分敏感",
        "偏振角未报告"
      ],
      "boundary": "这是特定实验条件下的 operational magic 工作点；162 a.u. 是 ¹S₀ 半经验模型值。"
    }
  ],
  "interactionAnchors": [
    {
      "id": "peper-34-c6",
      "isotope": 171,
      "pairState": "triplet-connected |ν=54.28, L=0, F=1/2, mF=−1/2⟩ 原子对",
      "nu": 54.28,
      "n": null,
      "magneticField": {
        "value": 4.88,
        "uncertainty": 0.06,
        "unit": "G"
      },
      "theta": "π/2",
      "c6OverH": {
        "value": 34,
        "uncertainty": null,
        "unit": "GHz·µm⁶",
        "approximate": true,
        "uncertaintyNote": "原文未给出 C₆ 数值不确定度"
      },
      "distanceRange": {
        "min": 3.3,
        "max": 4.5,
        "unit": "µm"
      },
      "evidenceKind": "model-benchmarked-by-measurement",
      "reviewStatus": "specific-state-reference",
      "sourceIds": [
        "peper-2025-prx"
      ],
      "sourceLocator": "Peper et al. (2025), Section IV and Fig. 6, published PDF p.8",
      "conditions": [
        "实验距离按 0.97 因子缩放后与 MQDT pair-shift 比较",
        "角向差异或各向异性约 46%",
        "两个原子均取 mF=−1/2"
      ],
      "boundary": "仅作为该指定态、磁场和几何条件下的近似文献锚点；不得映射成 n=57 的通用 ¹⁷¹Yb C₆，也不得用于 n¹¹ 外推。"
    }
  ],
  "missingQuantities": [
    {
      "quantity": "¹⁷¹Yb 里德堡 nS 逐态静态极化率",
      "status": "pending",
      "reason": "审计资料尚未批准进入生产数据；必须绑定 ν/n、分支、F、mF、离子芯阈值和外场。"
    },
    {
      "quantity": "逐态阻塞半径",
      "status": "pending",
      "reason": "没有经核查的逐态 C₆、Rabi 频率定义和阈值约定；不从历史错误锚点派生。"
    }
  ]
};
