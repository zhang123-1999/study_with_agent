{
  "turn_type": "first_contact",
  "title": "roll 安装角为何不可观",

  "problem_framing": "安装角描述 IMU 坐标系相对于车体坐标系的固定旋转，三个分量分别对应 roll、pitch、yaw。本问题的精确形式不是「roll 安装角不影响解算」——它确实出现在旋转矩阵 $R_b^v$ 中。精确表述是：**在典型车辆行驶条件下，roll 安装角误差对 GNSS 速度量测残差的一阶灵敏度为零**。这是一个需要从量测方程结构上分析的可观性问题。",

  "derivation": "在 Kalman 滤波框架下，状态可观性由可观性矩阵决定：\n\n$$\\mathcal{O} = \\begin{bmatrix} H \\\\ HF \\\\ HF^2 \\\\ \\vdots \\end{bmatrix}$$\n\n若 $\\mathcal{O}$ 中对应 $\\delta\\phi_r$ 的列存在秩亏，则该状态不可观。\n\nGNSS 提供导航系下速度量测，INS 解算同样输出导航系速度，两者残差构成量测方程。设 roll 安装角误差为 $\\delta\\phi_r$（绕 $x$ 轴的小角度旋转），其对速度的一阶影响为：\n\n$$\\delta \\mathbf{v} = \\delta\\phi_r \\cdot (\\mathbf{e}_x \\times \\mathbf{v}^b)$$\n\n车辆地面行驶时，速度矢量主要沿车体 $x$ 轴：$\\mathbf{v}^b \\approx [v, 0, 0]^\\top$，代入得：\n\n$$\\delta\\phi_r \\cdot (\\mathbf{e}_x \\times \\mathbf{v}^b) = \\delta\\phi_r \\cdot \\begin{bmatrix}1\\\\0\\\\0\\end{bmatrix} \\times \\begin{bmatrix}v\\\\0\\\\0\\end{bmatrix} = \\mathbf{0}$$\n\n$H$ 中 $\\delta\\phi_r$ 对应列为零向量，$\\delta\\phi_r$ 不可观。",

  "tension": "$\\delta\\phi_r$ 明确出现在旋转矩阵 $R_b^v$ 中，改变了 IMU 与车体坐标系之间的几何关系。为什么这个几何变化对量测没有影响？\n\n原因在于旋转轴与被旋转矢量之间的关系：**绕某轴的旋转对平行于该旋转轴的矢量没有一阶效应**。roll 安装角误差是绕 $x$ 轴的旋转，车辆行驶时速度矢量近似平行于 $x$ 轴，叉积退化为零是旋转群代数结构的必然结果，不是近似或巧合。\n\n对比 pitch 安装角误差 $\\delta\\phi_p$（绕 $y$ 轴）：\n\n$$\\delta\\phi_p \\cdot (\\mathbf{e}_y \\times \\mathbf{v}^b) = \\delta\\phi_p \\cdot \\begin{bmatrix}0\\\\1\\\\0\\end{bmatrix} \\times \\begin{bmatrix}v\\\\0\\\\0\\end{bmatrix} = \\delta\\phi_p \\cdot \\begin{bmatrix}0\\\\0\\\\-v\\end{bmatrix} \\neq \\mathbf{0}$$\n\npitch 安装角误差在速度 $z$ 分量上产生与 $v$ 成比例的偏差，因此可观。",

  "diagram": {
    "type": "comparison",
    "title": "三个安装角误差的可观性对比",
    "caption": "可观性的根本条件是旋转轴与速度矢量不平行；前向行驶使 roll 轴与速度矢量共线，叉积退化为零",
    "columns": ["安装角误差", "旋转轴", "叉积 $\\mathbf{e}_i \\times \\mathbf{v}^b$（前向行驶）", "可观性"],
    "rows": [
      {
        "label": "$\\delta\\phi_r$（roll）",
        "values": ["$x$ 轴", "$\\mathbf{e}_x \\times [v,0,0]^\\top = \\mathbf{0}$", "【不可观】"]
      },
      {
        "label": "$\\delta\\phi_p$（pitch）",
        "values": ["$y$ 轴", "$\\mathbf{e}_y \\times [v,0,0]^\\top = [0,0,-v]^\\top$", "可观"]
      },
      {
        "label": "$\\delta\\phi_y$（yaw）",
        "values": ["$z$ 轴", "$\\mathbf{e}_z \\times [v,0,0]^\\top = [0,v,0]^\\top$", "可观"]
      }
    ]
  },

  "boundary": "上述结论成立的前提是 $\\mathbf{v}^b \\approx [v, 0, 0]^\\top$。当车辆存在显著横向速度 $v_y \\neq 0$（横向滑移或急速变道）时：\n\n$$\\mathbf{e}_x \\times [v_x, v_y, 0]^\\top = [0, 0, -v_y]^\\top \\neq \\mathbf{0}$$\n\nroll 安装角误差此时在速度 $z$ 分量产生可量测偏差，变得部分可观。路面横坡引入的横向比力分量产生类似效果。\n\n【关键区别】**可观性不是系统的固有属性，而是系统与运动激励的联合属性。** 同一状态量，在不同运动条件下，可观性结论可以完全不同。",

  "crack": "以上分析在 GNSS 速度量测框架下得出。车载导航中引入**非完整性约束（NHC）**后，在车体坐标系中增加了侧向与垂向速度为零的伪量测，量测方程结构改变。NHC 是否足以让 roll 安装角变得可观？这个问题的答案不是直觉上显然的，需要重新检验 $H$ 矩阵中 $\\delta\\phi_r$ 对应列的结构。"
}