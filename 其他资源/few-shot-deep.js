{
  "turn_type": "deepening",
  "title": "NHC 能否使 roll 安装角可观",

  "continuation": "上一轮建立的核心结论保留：roll 安装角不可观的根本原因是旋转轴与速度矢量平行，使量测方程中对 $\\delta\\phi_r$ 的一阶灵敏度退化为零。本轮在这个基础上检验 NHC 是否改变了这一结构。",

  "diagnosis": {
    "has_error": true,
    "error_point": "「NHC 约束了车体坐标系下的侧向速度，roll 安装角误差影响 $R_b^v$，两者存在关联」——这个推理链忽略了一个关键事实：NHC 量测方程使用的坐标系是 **IMU 坐标系**，而不是与 IMU 存在安装角偏差的真实车体坐标系。安装角是待标定的未知量，它不会自动出现在 NHC 的量测灵敏度里，除非量测方程显式包含真实车体系下的独立观测。",
    "correction": "NHC 的量测方程为：\n\n$$z_{NHC} = \\begin{bmatrix}0 \\\\ 0\\end{bmatrix} = \\begin{bmatrix}(R_n^b \\,\\mathbf{v}^n)_y \\\\ (R_n^b \\,\\mathbf{v}^n)_z\\end{bmatrix} + \\mathbf{w}$$\n\n其中 $R_n^b$ 是导航系到 IMU 坐标系的姿态矩阵，展开安装角关系：$R_n^b = R_v^b \\cdot R_n^v$。检验对 $\\delta\\phi_r$ 的灵敏度，前向运动条件下仍然涉及 $\\mathbf{e}_x \\times [v, 0, 0]^\\top = \\mathbf{0}$，结果仍为零。NHC 没有打破旋转对称性。"
  },

  "deepening": "NHC 与 GNSS 速度量测面对 roll 安装角时遭遇的是同一种对称性失败：量测轴与运动方向之间的平行对称性没有被任何新信息打破。\n\n你的推理指向了正确的方向——如果能在**真实车体坐标系**下独立建立量测，$\\delta\\phi_r$ 会通过 $R_b^v$ 进入量测方程。问题在于：所有可用量测都经过同一个安装角映射，无法从外部「看到」这个映射本身，除非运动激励主动打破平行对称性。",

  "diagram": {
    "type": "comparison",
    "title": "不同量测类型对 $\\delta\\phi_r$ 的可观性结构",
    "caption": "三种量测在前向行驶条件下面对相同的对称性失败，根本原因不随量测类型改变",
    "columns": ["量测类型", "$\\delta\\phi_r$ 灵敏度表达式", "前向行驶条件值", "可观性"],
    "rows": [
      {
        "label": "GNSS 速度量测",
        "values": ["$\\mathbf{e}_x \\times \\mathbf{v}^b$", "$\\mathbf{0}$", "不可观"]
      },
      {
        "label": "NHC 伪量测",
        "values": ["$\\mathbf{e}_x \\times \\mathbf{v}^b$（同上）", "$\\mathbf{0}$", "不可观"]
      },
      {
        "label": "GNSS（含横向运动）",
        "values": ["$\\mathbf{e}_x \\times [v_x, v_y, 0]^\\top$", "$[0, 0, -v_y]^\\top$", "部分可观"]
      }
    ]
  },

  "crack": "以上讨论都在被动估计框架下——依赖日常行驶数据，运动激励不可控。实际工程中安装角标定通常在专门设计的机动动作下完成。一个更深的问题是：如果主动设计标定机动——例如原地绕 $z$ 轴旋转，或强制引入横向运动——roll 安装角的可观性会如何变化？可观性矩阵的哪一阶项会首先出现非零？两种机动的激励效率是否相同？这把问题引向**主动可观性分析**与**最优激励轨迹设计**。"
}