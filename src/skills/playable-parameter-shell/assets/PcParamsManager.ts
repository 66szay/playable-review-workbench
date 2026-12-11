// 版本号：1.0.0002
import { _decorator, Color, Component, director, js, Quat, Rect, Size, Vec2, Vec3, Vec4 } from 'cc';
const { ccclass, executionOrder } = _decorator;

/** 参数声明；字段名属于与 html-shell 共用的协议，游戏侧只记录、不解释。 */
export interface PcParamOptions {
    label?: string;
    type?: string;
    group?: string;
    /** 分组顺序，数字越小越靠前；未设置排最后，相同顺序按中文拼音排序。同组取已设置的最小有限数值。 */
    groupOrder?: number;
    order?: number;
    hint?: string;
    hidden?: boolean;
    readonly?: boolean;
    /** 控件约束；数值选 'slider' / 'input'，枚举选 'select' / 'tab'（默认下拉框）；空对象数组需填写 itemType。 */
    options?: Record<string, unknown> & {
        control?: 'slider' | 'input' | 'select' | 'tab';
        /** 枚举选项；省略时壳从 @property({ type: Enum(...) }) 读取，手写列表优先。 */
        items?: { value: string | number; label?: string }[];
        /** 数组元素类型；matrix 默认 auto，允许混合数字、文字、布尔，也可显式约束类型。 */
        itemType?: string;
        /** matrix 各列类型；优先于 itemType，未指定的新增列回退 itemType 或 auto。 */
        columnTypes?: string[];
        /** matrix 列标题；未填写的列显示数字 ID，不限制列数。 */
        headers?: string[];
    };
    /** 资源和 JSON 文件注入仍由 html-shell 处理。 */
    target?: { injector: 'head-script' | 'json-file' | 'asset-file'; file?: string; pointer?: string };
}

const 元数据键 = '__pcParamMetaList__';
/** 由组件自身上报，必须与文件首行及工作台版本保持一致。 */
const 组件版本 = '1.0.0002';
type 参数原型 = { [元数据键]?: Map<string, PcParamOptions> };
const 引擎能力 = { Component, Color, Vec2, Vec3, Vec4, Size, Rect, Quat, getClassName: js.getClassName };

/** 游戏只知道同步接入协议；实现由 html-shell 注入游戏自身窗口。 */
interface 参数运行时 {
    version: number;
    /**
     * 扫描场景并同步完成参数覆盖和上报。
     * @param {NonNullable<ReturnType<typeof director.getScene>>} 场景 当前场景。
     * @param {typeof 引擎能力} 引擎 创建原生值及识别组件所需的最小 API。
     * @param {string} 声明键 原型上的元数据属性名。
     * @param {string} 版本 当前组件源码版本，用于工作台检查更新。
     * @returns {void} 无返回值。
     * @example 运行时.应用(场景, 引擎能力, 元数据键, 组件版本);
     * @remarks 不得异步加载，必须在业务读取字段之前完成。
     */
    应用(场景: NonNullable<ReturnType<typeof director.getScene>>, 引擎: typeof 引擎能力, 声明键: string, 版本: string): void;
}

/**
 * 声明可编辑字段，保留已有 pcParam 导出名和使用方式。
 * @param {string | PcParamOptions} 选项 标签简写或完整声明。
 * @returns {PropertyDecorator} 只登记元数据的属性装饰器。
 * @example @pcParam({ label: '速度', type: 'range', options: { min: 0, max: 10 } })
 * @remarks 每层原型独立保存 Map，避免子类修改父类或兄弟类的声明。
 */
export function pcParam(选项?: string | PcParamOptions): PropertyDecorator {
    const 声明 = typeof 选项 === 'string' ? { label: 选项 } : (选项 ?? {});
    /**
     * 将字段声明记录在当前原型。
     * @param {object} 目标 被装饰的组件原型。
     * @param {string | symbol} 字段 属性名。
     * @returns {void} 无返回值。
     * @example 登记(组件.prototype, '速度');
     * @remarks 重复声明覆盖自身条目，不复用继承的 Map。
     */
    return function 登记(目标: object, 字段: string | symbol): void {
        const 原型 = 目标 as 参数原型;
        if (!Object.prototype.hasOwnProperty.call(原型, 元数据键)) {
            Object.defineProperty(原型, 元数据键, { value: new Map(), writable: true });
        }
        原型[元数据键]!.set(String(字段), 声明);
    };
}

/** 参数接入组件；保留 ccclass 身份，已有场景挂载无需更换。 */
@ccclass('PcParamsManager')
@executionOrder(-10000)
export class PcParamsManager extends Component {
    /**
     * 在普通业务组件之前，将当前场景和组件版本交给壳提供的运行时。
     * @returns {void} 无返回值。
     * @example 将本组件挂到需要扫描的场景中的活动节点，例如空节点“参数管理”。
     * @remarks 挂载节点无需 Canvas；扫描范围是当前整个场景，与挂载节点的位置无关。
     * 编辑器预览或原生环境没有运行时时使用场景默认值；动态创建节点不在本次扫描范围。
     */
    public onLoad(): void {
        if (typeof window === 'undefined') return;
        const 运行时 = (window as Window & { __PC_RUNTIME__?: 参数运行时 }).__PC_RUNTIME__;
        const 场景 = director.getScene();
        if (!运行时 || !场景) return;
        if (运行时.version !== 2 || typeof 运行时.应用 !== 'function') {
            console.warn('[PC Params] 参数运行时版本不兼容，请使用新版 html-shell。');
            return;
        }
        运行时.应用(场景, 引擎能力, 元数据键, 组件版本);
    }
}
