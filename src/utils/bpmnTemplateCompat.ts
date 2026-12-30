/*
 * Copyright © 2026 Xuanhong Zhou (Anyilanxin, anyilanxin@aliyun.com)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @orcheng/bpmn-js@2026.12.3 与 @orcheng/bpmn-js-element-templates@2026.12.3
 * 之间的最小契约适配：补齐 bpmnReplace、moddleCopy 服务、Header 扩展类型注册，
 * 以及「更改元素」切回原生类型时的模版残留清理（与 anyi-platform 同款）。
 */
import { BpmnModelingModule } from '@orcheng/bpmn-js';

const EVENT_DEFINITION_TO_SYMBOL: Record<string, string> = {
  'bpmn:MessageEventDefinition': 'message',
  'bpmn:TimerEventDefinition': 'timer',
  'bpmn:ErrorEventDefinition': 'error',
  'bpmn:EscalationEventDefinition': 'escalation',
  'bpmn:SignalEventDefinition': 'signal',
  'bpmn:ConditionalEventDefinition': 'conditional',
  'bpmn:TerminateEventDefinition': 'terminate',
  'bpmn:LinkEventDefinition': 'link',
  'bpmn:CancelEventDefinition': 'cancel',
  'bpmn:CompensateEventDefinition': 'compensation',
};

const bpmnReplaceFactory = (modeling: {
  replaceElement(element: unknown, target: Record<string, unknown>): unknown;
}) => ({
  replaceElement(
    element: unknown,
    target: { type: string; eventDefinitionType?: string },
  ) {
    const next = target.eventDefinitionType
      ? {
          ...target,
          eventSymbol:
            EVENT_DEFINITION_TO_SYMBOL[target.eventDefinitionType] ??
            target.eventDefinitionType,
        }
      : target;
    return modeling.replaceElement(element, next);
  },
});
bpmnReplaceFactory.$inject = ['modeling'];

export const bpmnReplaceCompatModule = {
  __depends__: [BpmnModelingModule],
  bpmnReplace: ['factory', bpmnReplaceFactory],
};

interface ModdleElement {
  $type?: string;
  $parent?: ModdleElement;
  $descriptor?: { properties?: Array<{ name: string }> };
  get(name: string): unknown;
  set(name: string, value: unknown): void;
}

const DISALLOWED_PROPERTIES = new Set([
  'artifacts',
  'dataInputAssociations',
  'dataOutputAssociations',
  'default',
  'flowElements',
  'lanes',
  'incoming',
  'outgoing',
  'categoryValue',
]);

const ALLOWED_REFERENCES = new Set([
  'errorRef',
  'escalationRef',
  'messageRef',
  'signalRef',
  'dataObjectRef',
]);

class ModdleCopy {
  static $inject = ['eventBus', 'bpmnFactory', 'moddle'];

  constructor(
    private readonly eventBus: {
      on(event: string, listener: (ctx: Record<string, unknown>) => unknown): void;
      fire(event: string, ctx: Record<string, unknown>): unknown;
    },
    private readonly bpmnFactory: { create(type: string): ModdleElement },
    private readonly moddle: {
      ids: { assigned(id: string): boolean; claim(id: string, el: unknown): void };
      getPropertyDescriptor(el: unknown, name: string): { isReference: boolean; isId: boolean };
      getElementDescriptor(el: unknown): { isGeneric: boolean };
    },
  ) {
    this.eventBus.on('moddleCopy.canCopyProperties', (ctx) => {
      const names = ctx?.propertyNames as string[] | undefined;
      if (!names?.length) return undefined;
      return [...names].sort(
        (a, b) => Number(a === 'extensionElements') - Number(b === 'extensionElements'),
      );
    });

    this.eventBus.on('moddleCopy.canCopyProperty', (ctx) => {
      const { parent, property, propertyName } = (ctx ?? {}) as {
        parent?: ModdleElement;
        property?: unknown;
        propertyName?: string;
      };
      if (propertyName && ALLOWED_REFERENCES.has(propertyName)) return property;
      if (propertyName && DISALLOWED_PROPERTIES.has(propertyName)) return false;
      const descriptor = parent?.$descriptor;
      if (
        propertyName &&
        descriptor &&
        !descriptor.properties?.some((p) => p.name === propertyName)
      ) {
        return false;
      }
      return undefined;
    });

    this.eventBus.on('moddleCopy.canSetCopiedProperty', (ctx) => {
      const property = ctx?.property as { $type?: string; values?: unknown[] } | undefined;
      if (property?.$type === 'bpmn:ExtensionElements' && !property.values?.length) {
        return false;
      }
      return undefined;
    });
  }

  copyElement(
    source: ModdleElement,
    target: ModdleElement,
    propertyNames?: string[] | string | null,
    clone = false,
  ): ModdleElement {
    let names = Array.isArray(propertyNames)
      ? propertyNames
      : propertyNames
        ? [propertyNames]
        : (source.$descriptor?.properties ?? []).map((p) => p.name);

    const canCopy = this.eventBus.fire('moddleCopy.canCopyProperties', {
      propertyNames: names,
      sourceElement: source,
      targetElement: target,
      clone,
    });
    if (canCopy === false) return target;
    if (Array.isArray(canCopy)) names = canCopy as string[];

    for (const name of names) {
      const copied = this.copyProperty(source.get(name), target, name, clone);
      if (copied === undefined) continue;
      const canSet = this.eventBus.fire('moddleCopy.canSetCopiedProperty', {
        parent: target,
        property: copied,
        propertyName: name,
      });
      if (canSet === false) continue;
      target.set(name, copied);
    }
    return target;
  }

  copyProperty(
    property: unknown,
    parent: ModdleElement,
    propertyName: string,
    clone = false,
  ): unknown {
    const copied = this.eventBus.fire('moddleCopy.canCopyProperty', {
      parent,
      property,
      propertyName,
      clone,
    });
    if (copied === false) return undefined;
    if (copied) {
      const el = copied as ModdleElement;
      if (el.$type && !el.$parent) el.$parent = parent;
      return copied;
    }

    const descriptor = this.moddle.getPropertyDescriptor(parent, propertyName);
    if (descriptor.isReference) return undefined;
    if (descriptor.isId) {
      if (!property || typeof property !== 'string') return undefined;
      if (clone) return property;
      if (this.moddle.ids.assigned(property)) return undefined;
      this.moddle.ids.claim(property, parent);
      return property;
    }
    if (Array.isArray(property)) {
      return property
        .map((item) => this.copyProperty(item, parent, propertyName, clone))
        .filter((item) => item !== undefined);
    }
    if (property && typeof property === 'object' && '$type' in property) {
      if (this.moddle.getElementDescriptor(property).isGeneric) return undefined;
      const child = this.bpmnFactory.create((property as ModdleElement).$type!);
      child.$parent = parent;
      return this.copyElement(property as ModdleElement, child, null, clone);
    }
    return property;
  }
}

export const moddleCopyModule = {
  moddleCopy: ['type', ModdleCopy],
};

const orchengHeaderModdleFactory = (bpmnModdle: {
  moddle(): {
    registry: {
      typeMap: Record<string, unknown>;
      getPackage(prefix: string): unknown;
      registerType(type: Record<string, unknown>, pkg: unknown): void;
    };
  };
}) => {
  const moddle = bpmnModdle.moddle();
  if (moddle.registry.typeMap['orcheng:Header']) return null;
  const pkg = moddle.registry.getPackage('orcheng');
  moddle.registry.registerType(
    {
      name: 'Header',
      superClass: ['Element'],
      meta: { allowedIn: ['bpmn:Task', 'bpmn:ServiceTask'] },
      properties: [
        { name: 'key', type: 'String', isAttr: true },
        { name: 'value', type: 'String', isAttr: true },
      ],
    },
    pkg,
  );
  moddle.registry.registerType(
    {
      name: 'additionDynamics',
      superClass: ['Element'],
      properties: [{ name: 'values', type: 'Header', isMany: true }],
    },
    pkg,
  );
  return null;
};
orchengHeaderModdleFactory.$inject = ['bpmnModdle'];

export const orchengHeaderModdleModule = {
  __init__: ['orchengHeaderModdleRegistrar'],
  orchengHeaderModdleRegistrar: ['factory', orchengHeaderModdleFactory],
};

/** 后于内核 BpmnReplaceMenuProvider（默认 1000）执行，拿到内核已生成的原生「更改元素」条目 */
const AFTER_BUILTIN_REPLACE_PRIORITY = 500;

/**
 * 「更改元素」切回原生类型时的模版残留清理：
 * 内核 ReplaceElementHandler 会把旧 BO 的 orcheng:modelerTemplate 等描述符属性复制到新 BO，
 * 上游只在旧命令 shape.replace 下清理；这里包装内核原生 replace-* 条目，
 * 替换完成后若原元素带模版则执行 propertiesPanel.removeTemplate 清除模版元数据。
 * exclude replace-template-*（chooser 注入的模版替换条目）。
 */
class TemplateReplaceMenuCleaner {
  static $inject = ['popupMenu', 'elementTemplates', 'commandStack', 'elementRegistry'];

  constructor(
    private readonly popupMenu: {
      registerProvider(id: string, priority: number, provider: unknown): void;
    },
    private readonly elementTemplates: { get(element: unknown): unknown },
    private readonly commandStack: { execute(command: string, context: Record<string, unknown>): void },
    private readonly elementRegistry: { get(id: string): { id: string } | undefined },
  ) {
    this.popupMenu.registerProvider('bpmn-replace', AFTER_BUILTIN_REPLACE_PRIORITY, this);
  }

  getPopupMenuEntries(element: { id: string }) {
    return (entries: Record<string, { action?: () => void }>) => {
      const oldTemplate = this.elementTemplates.get(element);
      if (!oldTemplate) {
        return entries;
      }
      const next: Record<string, { action?: () => void }> = { ...entries };
      for (const [id, entry] of Object.entries(next)) {
        if (
          !id.startsWith('replace-') ||
          id.startsWith('replace-template-') ||
          typeof entry.action !== 'function'
        ) {
          continue;
        }
        const originalAction = entry.action;
        next[id] = {
          ...entry,
          action: () => {
            originalAction();
            const updated = this.elementRegistry.get(element.id);
            if (updated) {
              this.commandStack.execute('propertiesPanel.removeTemplate', {
                element: updated,
                oldTemplate,
              });
            }
          },
        };
      }
      return next;
    };
  }
}

export const templateReplaceMenuModule = {
  __init__: ['templateReplaceMenuCleaner'],
  templateReplaceMenuCleaner: ['type', TemplateReplaceMenuCleaner],
};
