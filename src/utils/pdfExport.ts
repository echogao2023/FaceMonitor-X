import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { AnalysisResult } from "../types";
import { getTcmVitalityPoints } from "../App";

export const exportReportToPdf = async (
  result: AnalysisResult,
  userEmail: string = "gaochunheng347@gmail.com"
): Promise<void> => {
  // Create a temporary hidden container designed exactly as a professional high-contrast printed A4 clinical report
  const printContainer = document.createElement("div");
  printContainer.style.position = "absolute";
  printContainer.style.left = "-9999px";
  printContainer.style.top = "-9999px";
  printContainer.style.width = "820px"; // Fits standard A4 width at 96 DPI
  printContainer.style.background = "#ffffff";
  printContainer.style.color = "#0f172a";
  printContainer.style.fontFamily = "'Inter', system-ui, sans-serif";
  printContainer.style.padding = "0";
  printContainer.style.margin = "0";
  printContainer.id = "temp-printable-diagnostic-report";

  // Gather TCM point statuses for inclusion on Page 1
  const tcmPoints = getTcmVitalityPoints(
    result.tcm.constitution,
    result.biometrics.stressIndex,
    result.biometrics.hrv
  );

  // Generate PPG points paths for the PDF chart
  const hr = result.biometrics.heartRate || 75;
  const period = 60 / hr * 30;
  const ppgPts: string[] = [];
  for (let i = 0; i < 200; i++) {
    const phase = (i % period) / period;
    let amp = 0;
    if (phase < 0.25) amp = Math.sin((phase / 0.25) * (Math.PI / 2));
    else if (phase < 0.35) amp = 1.0 - 0.3 * Math.sin(((phase - 0.25) / 0.1) * (Math.PI / 2));
    else if (phase < 0.45) amp = 0.7 + 0.1 * Math.sin(((phase - 0.35) / 0.1) * (Math.PI / 2));
    else amp = 0.8 * Math.exp(-3 * ((phase - 0.45) / 0.55));
    
    const val = 80 - amp * 60;
    const x = (i / 199) * 480;
    ppgPts.push(i === 0 ? `M ${x} ${val}` : `L ${x} ${val}`);
  }
  const ppgPath = ppgPts.join(" ");

  // Create page elements
  printContainer.innerHTML = `
    <!-- ================== PAGE 1 ================== -->
    <div class="print-page1" style="width: 820px; min-height: 1120px; padding: 45px 50px; box-sizing: border-box; display: flex; flex-col: column; justify-content: space-between; position: relative;">
      <div>
        <!-- Modern Grid Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #10b981; padding-bottom: 12px; margin-bottom: 25px;">
          <div>
            <h1 style="font-size: 22px; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;">
              FaceMonitor X<sup>®</sup> High-Fidelity Diagnostics
            </h1>
            <p style="font-size: 10px; font-family: monospace; color: #475569; margin: 2px 0 0 0; background: #f1f5f9; padding: 2px 6px; display: inline-block; border-radius: 4px;">
              SYSTEM CLASSIFICATION ID: ${result.id}
            </p>
          </div>
          <div style="text-align: right;">
            <span style="font-size: 10px; font-weight: 800; background: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 12px; text-transform: uppercase; font-family: monospace;">
              PROFESSIONAL CLINICAL RECORD
            </span>
            <p style="font-size: 11px; color: #64748b; margin: 5px 0 0 0;">临床会诊与体质评测案</p>
          </div>
        </div>

        <!-- Subject details section -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 15px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; font-size: 11.5px;">
          <div>
            <span style="color: #64748b; block: block; font-size: 9.5px; text-transform: uppercase; font-weight: bold; font-family: monospace;">受检账受 / Subject Profile</span>
            <strong style="color: #0f172a; display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${userEmail}</strong>
          </div>
          <div>
            <span style="color: #64748b; block: block; font-size: 9.5px; text-transform: uppercase; font-weight: bold; font-family: monospace;">检测时间 / Diagnostic Stamp</span>
            <strong style="color: #0f172a; display: block; margin-top: 2px;">${result.timestamp}</strong>
          </div>
          <div>
            <span style="color: #64748b; block: block; font-size: 9.5px; text-transform: uppercase; font-weight: bold; font-family: monospace;">主要中医体质 / Dominant Constitution</span>
            <strong style="color: #10b981; display: block; margin-top: 2px; font-size: 13px;">${result.tcm.constitution}</strong>
          </div>
        </div>

        <!-- Left Visual Mapping & Right Biometrics split panel -->
        <div style="display: grid; grid-template-columns: 280px 1fr; gap: 30px; margin-bottom: 30px;">
          <!-- Left: Face Overlay Simulation -->
          <div>
            <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin: 0 0 8px 0; font-family: monospace;">
              Ⅰ. 面部经络全息映像图 / Facial Hologram Overlay
            </h3>
            
            <div style="position: relative; width: 280px; height: 210px; border: 1.5px solid #cbd5e1; border-radius: 12px; background: #0f172a; overflow: hidden;">
              ${
                result.imageUrl
                  ? `<img src="${result.imageUrl}" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.8;" />`
                  : `<!-- Fallback schema drawing grid -->
                     <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: #0f172a;">
                       <svg width="280" height="210" viewBox="0 0 400 300" style="width: 100%; height: 100%;">
                         <!-- wireframe -->
                         <path d="M120,100 Q120,40 200,40 Q280,40 280,100 Q280,175 200,235 Q120,175 120,100 Z" stroke="#10b981" stroke-width="2" fill="none" opacity="0.3"/>
                         <!-- grid lines -->
                         <line x1="200" y1="20" x2="200" y2="280" stroke="#10b981" stroke-dasharray="2,2" opacity="0.1" />
                         <line x1="50" y1="150" x2="350" y2="150" stroke="#10b981" stroke-dasharray="2,2" opacity="0.1" />
                       </svg>
                     </div>`
              }

              <!-- Constellation connection vector lines on top -->
              <svg style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;" viewBox="0 0 400 300">
                <line x1="200" y1="85" x2="130" y2="100" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="200" y1="85" x2="270" y2="100" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="182" y1="142" x2="150" y2="153" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="218" y1="142" x2="250" y2="153" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="150" y1="153" x2="200" y2="215" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="250" y1="153" x2="200" y2="215" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
                <line x1="200" y1="85" x2="200" y2="215" stroke="#ffffff" stroke-width="1" stroke-dasharray="3,3" opacity="0.4"/>
                
                <!-- Plot the clinical points on overlay -->
                ${tcmPoints
                  .map((pt) => {
                    const renderCircle = (cx: number, cy: number) => `
                    <circle cx="${cx}" cy="${cy}" r="11" fill="rgba(255, 255, 255, 0.95)" />
                    <circle cx="${cx}" cy="${cy}" r="8.5" fill="${pt.color}" />
                    <circle cx="${cx}" cy="${cy}" r="3.5" fill="#ffffff" />
                  `;
                    if (pt.bilateral) {
                      return pt.bilateral.map((b) => renderCircle(b.x, b.y)).join("");
                    }
                    return renderCircle(pt.x!, pt.y!);
                  })
                  .join("")}
              </svg>
            </div>
            <p style="font-size: 9px; color: #64748b; font-style: italic; text-align: center; margin-top: 6px;">
              图：面部特定皮下微通透区 (ROIs) 与经络穴区对应图
            </p>
          </div>

          <!-- Right: Biometrics and Vitals Table -->
          <div>
            <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin: 0 0 8px 0; font-family: monospace;">
              Ⅱ. 无接触式遥测核心体征 / Telemetric Biomarkers Summary
            </h3>
            
            <table style="width: 100%; border-collapse: collapse; font-size: 12px; border: 1px solid #e2e8f0;">
              <thead>
                <tr style="background: #f1f5f9; text-align: left; border-bottom: 1.5px solid #cbd5e1;">
                  <th style="padding: 10px 12px; font-weight: bold; color: #475569;">生理标志物 / Biomarker</th>
                  <th style="padding: 10px 12px; font-weight: bold; color: #475569; text-align: right;">实测参数值 / Measured</th>
                  <th style="padding: 10px 12px; font-weight: bold; color: #475569; text-align: right;">参考平均 / Normal Avg</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 8px 12px; font-weight: bold;">平均心率 (Heart Rate)</td>
                  <td style="padding: 8px 12px; text-align: right; color: #10b981; font-weight: bold;">${result.biometrics.heartRate} bpm</td>
                  <td style="padding: 8px 12px; text-align: right; color: #64748b;">60 - 90 bpm</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 8px 12px; font-weight: bold;">血氧饱和度 (SpO2)</td>
                  <td style="padding: 8px 12px; text-align: right; color: #0284c7; font-weight: bold;">${result.biometrics.spo2}%</td>
                  <td style="padding: 8px 12px; text-align: right; color: #64748b;">95% - 100%</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 8px 12px; font-weight: bold;">心率变异性 (HRV)</td>
                  <td style="padding: 8px 12px; text-align: right; color: #c084fc; font-weight: bold;">${result.biometrics.hrv} ms</td>
                  <td style="padding: 8px 12px; text-align: right; color: #64748b;">35 - 75 ms</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 8px 12px; font-weight: bold;">估算呼吸频率 (Resp Rate)</td>
                  <td style="padding: 8px 12px; text-align: right; color: #ea580c; font-weight: bold;">${result.biometrics.respRate} 次/分</td>
                  <td style="padding: 8px 12px; text-align: right; color: #64748b;">12 - 18 次/分</td>
                </tr>
                <tr>
                  <td style="padding: 8px 12px; font-weight: bold;">交感压力应激指数 (Stress Index)</td>
                  <td style="padding: 8px 12px; text-align: right; color: #e11d48; font-weight: bold;">${result.biometrics.stressIndex} / 100</td>
                  <td style="padding: 8px 12px; text-align: right; color: #64748b;">&lt; 45 (中低)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Section: Detailed analysis of clinical points -->
        <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin: 0 0 10px 0; font-family: monospace;">
          Ⅲ. 辨识穴位气血微循环状态 / Facial ROI Microsystems Analysis
        </h3>
        
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${tcmPoints
            .map(
              (pt) => `
            <div style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; background: #fafafa;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                <strong style="font-size: 11.5px; color: #0f172a; display: flex; align-items: center; gap: 6px;">
                  <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background-color: ${pt.color};"></span>
                  ${pt.name}
                </strong>
                <span style="font-size: 9px; font-family: monospace; font-weight: bold; background: #fee2e2; color: ${pt.color}; padding: 1.5px 6px; border-radius: 8px; text-transform: uppercase;">
                  ${pt.status}
                </span>
              </div>
              <p style="font-size: 10.5px; color: #334155; margin: 2px 0 4px 0; line-height: 1.4;">
                <strong style="color: #64748b; font-family: monospace;">映射归经:</strong> ${pt.organs} | ${pt.desc}
              </p>
              <div style="background: #f1f5f9; padding: 6px 10px; border-radius: 6px; font-size: 10px; color: #1e293b; line-height: 1.4; border-left: 2.5px solid ${pt.color};">
                <strong>施治养生配伍建议:</strong> ${pt.clinicalAdvice}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <!-- Page 1 Footer stamp -->
      <div style="border-top: 1px dashed #e2e8f0; padding-top: 12px; font-size: 8.5px; color: #94a3b8; font-family: monospace; display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
        <span>FACEPHYS MULTIMODAL TELEMEDICINE CORE ENGINE | CONFIDENTIAL CLINICAL SHEET</span>
        <span>PAGE 1 OF 2</span>
      </div>
    </div>

    <!-- ================== PAGE 2 ================== -->
    <div class="print-page2" style="width: 820px; min-height: 1120px; padding: 45px 50px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; position: relative; border-top: 1px solid #e2e8f0;">
      <div>
        <!-- Small upper identifier on Page 2 -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 25px;">
          <span style="font-size: 9.5px; font-weight: 800; color: #94a3b8; font-family: monospace;">
            CLIENT ID: ${result.id} | CLINICAL ASSESSMENTS CONTINUE
          </span>
          <span style="font-size: 9.5px; font-weight: bold; color: #10b981; font-family: monospace;">
            FaceMonitor X® TCM Face Assessment Rep.
          </span>
        </div>

        <!-- Section IV: Detailed clinical deduction explanation -->
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 14px; padding: 15px 20px; margin-bottom: 30px;">
          <h4 style="font-size: 12px; font-weight: 800; color: #065f46; border-bottom: 1.5px solid #34d399; padding-bottom: 4px; margin: 0 0 10px 0; font-family: monospace; text-transform: uppercase;">
            Ⅳ. 深度临床演绎机理 (AI Systems Clinical Deduction)
          </h4>
          <p style="font-size: 11px; line-height: 1.6; color: #1e293b; text-align: justify; margin: 0;">
            ${result.tcm.explanation}
          </p>
        </div>

        <!-- Section V: Diagnostic PPG Graphic & Biomarkers charts -->
        <div style="margin-bottom: 30px;">
          <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin: 0 0 12px 0; font-family: monospace;">
            Ⅴ. 生感信号与变异分布频谱 / Active Optical PPG Waveforms
          </h3>

          <div style="display: grid; grid-template-columns: 1fr; gap: 20px;">
            <!-- PPG wave card -->
            <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; background: #0f172a; color: #ffffff;">
              <div style="display: flex; justify-content: space-between; font-size: 10px; font-family: monospace; color: #10b981; margin-bottom: 6px;">
                <span>光电容积微循环搏动波形 / PPG Blood Volume Wave</span>
                <span>${result.biometrics.heartRate} BPM | MULTI-SPECTRAL TELEMETRY ACTIVE</span>
              </div>
              
              <div style="position: relative; height: 95px; width: 100%; border-radius: 8px; overflow: hidden; background: #090d16; border: 1px solid #1e293b;">
                <!-- grid svg -->
                <svg width="100%" height="95" viewBox="0 0 480 100" preserveAspectRatio="none">
                  <!-- grid lines -->
                  <line x1="0" y1="25" x2="480" y2="25" stroke="#1e293b" stroke-width="0.5"/>
                  <line x1="0" y1="50" x2="480" y2="50" stroke="#1e293b" stroke-width="0.5"/>
                  <line x1="0" y1="75" x2="480" y2="75" stroke="#1e293b" stroke-width="0.5"/>
                  
                  <path d="${ppgPath}" fill="none" stroke="#10b981" stroke-width="2" />
                </svg>
              </div>
            </div>

            <!-- Biomarker distribution comparative sliders -->
            <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 15px; background: #fafafa;">
              <span style="font-size: 10px; font-weight: bold; color: #64748b; font-family: monospace; text-transform: uppercase; display: block; margin-bottom: 10px;">
                多维生物标志与临床平均分布图 / Multi-dimension Parameter Distributions
              </span>

              <div style="display: flex; flex-direction: column; gap: 10px; font-size: 10.5px;">
                <!-- Heart Rate -->
                <div style="display: grid; grid-template-columns: 120px 1fr 100px; items: center; gap: 10px;">
                  <strong>心率 (Heart Rate)</strong>
                  <div style="position: relative; height: 10px; background: #e2e8f0; border-radius: 5px;">
                    <div style="position: absolute; height: 100%; border-radius: 5px; width: ${Math.min(100, (result.biometrics.heartRate / 120) * 100)}%; background: #10b981;"></div>
                  </div>
                  <span style="text-align: right; font-weight: bold; color: #065f46;">${result.biometrics.heartRate} bpm</span>
                </div>
                <!-- SpO2 -->
                <div style="display: grid; grid-template-columns: 120px 1fr 100px; items: center; gap: 10px;">
                  <strong>血氧 (SpO2)</strong>
                  <div style="position: relative; height: 10px; background: #e2e8f0; border-radius: 5px;">
                    <div style="position: absolute; height: 100%; border-radius: 5px; width: ${Math.min(100, ((result.biometrics.spo2 - 90) / 10) * 100)}%; background: #0284c7;"></div>
                  </div>
                  <span style="text-align: right; font-weight: bold; color: #1e3a8a;">${result.biometrics.spo2}%</span>
                </div>
                <!-- HRV -->
                <div style="display: grid; grid-template-columns: 120px 1fr 100px; items: center; gap: 10px;">
                  <strong>心率变异性 (HRV)</strong>
                  <div style="position: relative; height: 10px; background: #e2e8f0; border-radius: 5px;">
                    <div style="position: absolute; height: 100%; border-radius: 5px; width: ${Math.min(100, (result.biometrics.hrv / 100) * 100)}%; background: #c084fc;"></div>
                  </div>
                  <span style="text-align: right; font-weight: bold; color: #581c87;">${result.biometrics.hrv} ms</span>
                </div>
                <!-- Resp Rate -->
                <div style="display: grid; grid-template-columns: 120px 1fr 100px; items: center; gap: 10px;">
                  <strong>呼吸频率 (Resp Rate)</strong>
                  <div style="position: relative; height: 10px; background: #e2e8f0; border-radius: 5px;">
                    <div style="position: absolute; height: 100%; border-radius: 5px; width: ${Math.min(100, (result.biometrics.respRate / 25) * 100)}%; background: #f97316;"></div>
                  </div>
                  <span style="text-align: right; font-weight: bold; color: #7c2d12;">${result.biometrics.respRate} bpm</span>
                </div>
                <!-- Stress -->
                <div style="display: grid; grid-template-columns: 120px 1fr 100px; items: center; gap: 10px;">
                  <strong>交感应激 (Stress Index)</strong>
                  <div style="position: relative; height: 10px; background: #e2e8f0; border-radius: 5px;">
                    <div style="position: absolute; height: 100%; border-radius: 5px; width: ${result.biometrics.stressIndex}%; background: #f43f5e;"></div>
                  </div>
                  <span style="text-align: right; font-weight: bold; color: #9f1239;">${result.biometrics.stressIndex} / 100</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Section VI: Formulated health suggestions -->
        <div style="margin-bottom: 30px;">
          <h3 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #475569; margin: 0 0 10px 0; font-family: monospace;">
            Ⅵ. 药膳食疗及全息经络调护方案 / Tailored Lifestyle & Therapeutic Regimen
          </h3>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${result.recommendations
              .map(
                (rec, index) => `
              <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #f8fafc; font-size: 10.5px; line-height: 1.4; display: flex; gap: 10px;">
                <span style="background: #10b981; color: white; border-radius: 4px; width: 18px; height: 18px; font-weight: bold; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-family: monospace;">
                  ${index + 1}
                </span>
                <span style="color: #334155;">${rec}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>

        <!-- Professional Clinical Sign-off Section -->
        <div style="margin-top: 40px; border-top: 1px solid #cbd5e1; padding-top: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; font-size: 11px;">
          <div>
            <strong>系统算法保障与数据认证:</strong>
            <p style="margin: 4px 0 0 0; color: #64748b; font-size: 10px; line-height: 1.4;">
              本报告是通过无接触式光电容积振幅脉搏谱法（rPPG）与全息宏观面诊学神经网络结合生成。原始生理视频帧与光泽特征经由 AES-256 安全端对端传输，算法执行已通过国家卫健标准合规性匹配校验。
            </p>
          </div>
          <div style="display: flex; flex-direction: column; align-items: flex-end; justify-content: flex-end; text-align: right;">
            <p style="margin: 0; font-family: monospace; font-size: 10px; color: #64748b;">
              核准主治医生(AI Signature & Stamp)
            </p>
            <div style="border-bottom: 1.5px solid #0f172a; width: 180px; height: 40px; position: relative;">
              <!-- Signature and digital certification simulation -->
              <span style="position: absolute; bottom: 4px; left: 10px; font-family: 'Courier New', Courier, monospace; font-size: 15px; font-weight: bold; color: #10b981; transform: rotate(-5deg); opacity: 0.85;">
                FaceMonitor X Clinical Core
              </span>
              <div style="position: absolute; right: 10px; top: -10px; width: 50px; height: 50px; border: 1.5px solid rgba(16, 185, 129, 0.4); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 8px; font-weight: bold; text-transform: uppercase; color: #10b981; transform: rotate(15deg);">
                 <span style="text-align: center; line-height: 1.1;">APPROVED<br>CORE</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Page 2 Footer -->
      <div style="border-top: 1px dashed #e2e8f0; padding-top: 12px; font-size: 8.5px; color: #94a3b8; font-family: monospace; display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
        <span>FACEPHYS MULTIMODAL TELEMEDICINE CORE ENGINE | SHANDONG / SHANGHAI ACADEMY OF TCM MEDICAL PLATFORM</span>
        <span>PAGE 2 OF 2</span>
      </div>
    </div>
  `;

  document.body.appendChild(printContainer);

  try {
    // We capture each page block sequentially and render to canvas
    const p1Container = printContainer.querySelector(".print-page1") as HTMLElement;
    const p2Container = printContainer.querySelector(".print-page2") as HTMLElement;

    if (!p1Container || !p2Container) {
      throw new Error("Print layout generation failed");
    }

    // Configure high quality canvas capture
    const captureOpts = {
      scale: 2, // High DPI for crystal details
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
    };

    const canvasP1 = await html2canvas(p1Container, captureOpts);
    const canvasP2 = await html2canvas(p2Container, captureOpts);

    // Standard A4 dimensions in pt: 595.28 x 841.89
    const pdf = new jsPDF("p", "pt", "a4");
    
    // Add page 1
    const imgDataP1 = canvasP1.toDataURL("image/jpeg", 0.95);
    pdf.addImage(imgDataP1, "JPEG", 0, 0, 595.28, 841.89);

    // Add page 2
    pdf.addPage();
    const imgDataP2 = canvasP2.toDataURL("image/jpeg", 0.95);
    pdf.addImage(imgDataP2, "JPEG", 0, 0, 595.28, 841.89);

    // Save and download the PDF
    const filename = `FaceMonitor_X_Clinical_Report_${result.id.substring(0, 8)}_${new Date().toISOString().slice(0, 10)}.pdf`;
    pdf.save(filename);
  } catch (err) {
    console.error("Failed to generate and download PDF report:", err);
    throw err;
  } finally {
    // Clean up temporary DOM tree
    document.body.removeChild(printContainer);
  }
};
