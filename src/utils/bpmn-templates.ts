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

import { Ids } from 'ids';

const ids = new Ids([36, 36, 1]);

/**
 * 创建空的 BPMN 流程 XML（鲲鹏扩展命名空间）
 */
export function createEmptyBpmn(): string {
  const definitionsId = ids.nextPrefixed('Definitions_');
  const processId = ids.nextPrefixed('Process_');
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  id="${definitionsId}"
                  targetNamespace="http://bpmn.io/schema/bpmn"
                  xmlns:orcheng="http://anyilanxin.com/orcheng/schema/bpmn/1.0"
                  xmlns:modeler="http://anyilanxin.com/orcheng/schema/modeler/1.0"
                  exporter="Orcheng Modeler" exporterVersion="${__APP_VERSION__}"
                  modeler:executionPlatform="Orcheng Cloud"
                  modeler:executionPlatformVersion="${__APP_VERSION__}">
  <bpmn:process id="${processId}" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="${processId}">
      <bpmndi:BPMNShape id="_BPMNShape_StartEvent_2" bpmnElement="StartEvent_1">
        <dc:Bounds x="179" y="159" width="36" height="36" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}
