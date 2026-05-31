// 悬浮球功能配置（数据驱动一环/二环/三环）。
// 一环顺序按需求：1.笔 2.板擦 3.截屏 4.更多 5.学科工具 6.撤销 7.选择
export const RING1 = [
  { id: 'pen', label: '笔', icon: 'pen' },
  { id: 'eraser', label: '板擦', icon: 'eraser' },
  { id: 'screenshot', label: '截屏', icon: 'screenshot' },
  { id: 'more', label: '更多', icon: 'more' },
  { id: 'subject', label: '学科工具', icon: 'subject' },
  { id: 'undo', label: '撤销', icon: 'undo' },
  { id: 'select', label: '选择', icon: 'select' },
]

// ① 笔：二环=笔种（对齐 GoodNotes）
export const PEN_TYPES = [
  { id: 'fountain', label: '钢笔', icon: 'fountain', width: 4 },
  { id: 'pencil', label: '铅笔', icon: 'pencil', width: 3 },
  { id: 'highlighter', label: '荧光笔', icon: 'highlighter', width: 18, alpha: 0.42 },
  { id: 'marker', label: '马克笔', icon: 'marker', width: 8 },
  { id: 'brush', label: '毛笔', icon: 'brush', width: 7 },
]
// ① 笔：三环=颜色（三常用色 + 自定义 + 取色器 + 调色盘）
export const PEN_COLORS = [
  { id: 'red', kind: 'color', color: '#ff3b30' },
  { id: 'blue', kind: 'color', color: '#0a84ff' },
  { id: 'black', kind: 'color', color: '#1d1d1f' },
  { id: 'custom', kind: 'custom', label: '自定义' },
  { id: 'eyedropper', kind: 'eyedropper', label: '取色器' },
  { id: 'palette', kind: 'palette', label: '调色盘' },
]

// ② 板擦：二环（笔迹擦除 / 像素擦除 / 大小 / 清屏）
export const ERASER_OPTS = [
  { id: 'stroke', label: '笔迹擦除' },
  { id: 'pixel', label: '像素擦除' },
  { id: 'size', label: '大小' },
  { id: 'clear', label: '清屏' },
]

// ③ 截屏：二环
export const SCREENSHOT_OPTS = [
  { id: 'region', label: '选区截图' },
  { id: 'full', label: '全屏截图' },
]

// ④ 更多：二环 + 设置三环
export const MORE_OPTS = [
  { id: 'voice', label: '语音助手' },
  { id: 'settings', label: '设置' },
  { id: 'rollcall', label: '随机点名' },
]
export const SETTINGS_OPTS = [
  { id: 'layout', label: '布局' },
  { id: 'resize', label: '调整大小' },
  { id: 'reset', label: '重置' },
]

// ⑤ 学科工具：当前学科 + 其它学科（三环=各科）
export const SUBJECTS = [
  { id: '数学', label: '数学' },
  { id: '语文', label: '语文' },
  { id: '英语', label: '英语' },
  { id: '科学', label: '科学' },
]
export const SUBJECT_TOOLS = {
  数学: ['竖式规范排版', '数轴', '方格纸', '分数条', '单位换算', '角度/周长/面积标注', '对称轴', '平移旋转演示', '同类型题生成'],
  语文: ['生字注音', '组词造句', '笔顺演示', '田字格规范化', '拼音四线三格', '段落大意', '好词好句', '修改病句', '仿写句'],
  英语: ['单词卡', '自然拼读', '句子跟读', '中英互译', '替换练习', '情景对话'],
  科学: ['量角器', '天平', '电路元件', '显微视图', '实验记录表'],
}

// ⑦ 选择：二环（矩形 / 自由，均含智能选择）
export const SELECT_MODES = [
  { id: 'rect', label: '矩形选择' },
  { id: 'free', label: '自由选择' },
]

// 选择后 AI 菜单：通用 + 学科
export const AI_MENU = {
  通用: ['板书工整化', '内容整理', '重点提取', '生成练习', '生成提问', '降低难度', '错别字修正', '朗读'],
  数学: ['竖式规范排版', '数轴', '方格纸', '分数条', '单位换算', '角度/周长/面积标注', '对称轴', '平移旋转演示', '同类型题生成'],
  语文: ['生字注音', '组词造句', '笔顺演示', '田字格规范化', '拼音四线三格', '段落大意', '好词好句', '修改病句', '仿写句'],
  英语: ['单词卡', '自然拼读', '句子跟读', '中英互译', '替换练习', '情景对话'],
}
