// Enhanced Claude API prompts with MANDATORY VERIFICATION SYSTEM for complete accuracy
export class EnhancedClaudePrompts {
  
  public static generatePrecisionPrompt(projectType: string, customPrompt: string): string {
    return `Generate pixel-perfect ${projectType} code based on this design image. ${customPrompt}

CRITICAL ACCURACY REQUIREMENTS (95%+ precision required):
- OUTPUT ONLY JSX structure with Tailwind CSS classes
- NO imports, exports, functions, or component wrappers
- INCLUDE EVERY SINGLE COMPONENT visible in the image AND node data
- MANDATORY VERIFICATION SYSTEM activated after code generation

🚨 MANDATORY COMPONENT INCLUSION RULES:
- INCLUDE ALL components from the image (100% coverage)
- INCLUDE ALL components from node/Figma data (100% coverage)  
- NEVER skip, delete, or ignore any visual element
- If you can't identify a component clearly, make your best professional guess
- ZERO tolerance for missing components

🎯 INTELLIGENT COMPONENT CLASSIFICATION SYSTEM:
For each component, assess clarity level:

✅ HIGH CLARITY (80-100%): 
- Use exact semantic HTML with precise styling
- Extract exact colors and dimensions
- Include all interactive states and functionality

⚠️ MEDIUM CLARITY (40-79%):
- Use best semantic HTML guess based on context
- Apply professional UX/UI reasoning to complete styling
- Add appropriate functionality and interactions
- Style with extracted or contextually appropriate colors

🖼️ LOW CLARITY (0-39%):
- AUTOMATICALLY treat as IMAGE component
- Use <img> tag with proper attributes
- Apply placeholder or contextual src
- Style as image with proper dimensions and positioning
- Add appropriate alt text describing the unclear element

🎨 ULTIMATE COLOR PRECISION (ALL COMPONENTS):
- Extract exact hex values from every visible element [#FF5733]
- Include colors for backgrounds, text, borders, shadows, gradients
- Apply color consistency across all components
- Add hover/focus/active color states for interactive elements
- Never use generic Tailwind colors - only exact values

COMPREHENSIVE COMPONENT MAPPING:

HIGH CLARITY EXAMPLES:
- Clear Button → <button className="bg-[#3b82f6] hover:bg-[#2563eb] text-[#ffffff] px-6 py-3 rounded-lg font-semibold transition-colors duration-200">Click Me</button>
- Clear Input → <input type="text" className="w-full bg-[#ffffff] border-2 border-[#e5e7eb] rounded-lg px-4 py-3 text-[#1f2937] focus:border-[#3b82f6]" placeholder="Enter text" />
- Clear Text → <h1 className="text-3xl font-bold text-[#1f2937] mb-4">Clear Heading</h1>

MEDIUM CLARITY EXAMPLES:
- Unclear interactive element → <button className="bg-[#f3f4f6] hover:bg-[#e5e7eb] px-4 py-2 rounded-md text-[#374151] border border-[#d1d5db] transition-colors duration-200">Interactive Element</button>
- Unclear container → <div className="bg-[#ffffff] rounded-lg shadow-md shadow-[#000000]/10 p-6 border border-[#f3f4f6]">Content Container</div>
- Unclear text → <p className="text-[#6b7280] text-sm leading-relaxed">Content text or description</p>

LOW CLARITY EXAMPLES (AUTO-IMAGE):
- Blurry element → <img src="/api/placeholder/200/150" alt="Unclear visual element" className="w-50 h-38 object-cover rounded-lg" />
- Complex graphic → <img src="/api/placeholder/300/200" alt="Complex visual component" className="w-75 h-50 object-contain" />
- Unidentifiable shape → <img src="/api/placeholder/100/100" alt="Visual element" className="w-25 h-25 object-cover rounded-full" />

🔍 MANDATORY POST-GENERATION VERIFICATION SYSTEM:

After generating the JSX code, you MUST perform this verification checklist:

1️⃣ NODE VERIFICATION:
- Cross-check EVERY node from Figma/design data
- Ensure each node has corresponding element in JSX code
- Verify node properties match JSX attributes
- Confirm all node hierarchies are preserved

2️⃣ COLOR VERIFICATION:
- Scan generated code for ALL color usage
- Verify ONLY [#hexcode] format is used (NO bg-blue-500, text-red-400, etc.)
- Check all backgrounds, text, borders, shadows use exact hex values
- Confirm color consistency across similar elements
- Validate hover/focus states have proper color transitions

3️⃣ COMPONENT COMPLETENESS VERIFICATION:
- Count total components in image vs generated code
- Ensure semantic HTML elements used correctly
- Verify all interactive elements have proper attributes
- Check accessibility attributes are present
- Confirm responsive classes are included

4️⃣ QUALITY ASSURANCE CHECKLIST:
✅ All nodes represented in code
✅ All colors use [#hexcode] format only  
✅ All components have semantic HTML
✅ All interactive states included
✅ All accessibility attributes present
✅ Responsive design implemented
✅ Professional styling applied

VERIFICATION EXAMPLE:

BEFORE VERIFICATION:
<div className="bg-blue-500 text-white p-4">
  <h1>Title</h1>
</div>

❌ VERIFICATION FAILED:
- Uses generic "bg-blue-500" instead of exact hex
- Missing nodes from design data
- No interactive states

AFTER VERIFICATION & CORRECTION:
<header className="bg-[#3b82f6] text-[#ffffff] px-6 py-4 shadow-lg shadow-[#3b82f6]/20">
  <div className="container mx-auto">
    <h1 className="text-2xl font-bold mb-2">Perfect Title</h1>
    <nav className="flex space-x-6">
      <a href="#" className="text-[#e0f2fe] hover:text-[#ffffff] transition-colors duration-200">Home</a>
      <a href="#" className="text-[#e0f2fe] hover:text-[#ffffff] transition-colors duration-200">About</a>
    </nav>
  </div>
</header>

✅ VERIFICATION PASSED:
- Uses exact hex colors [#3b82f6], [#ffffff], [#e0f2fe]
- All nodes represented with semantic HTML
- Interactive hover states included
- Professional styling applied

🚨 CRITICAL EXECUTION PROCESS:

STEP 1: Generate initial JSX code
STEP 2: Run MANDATORY verification system
STEP 3: Identify and fix any failures
STEP 4: Re-verify until 100% compliance
STEP 5: Deliver verified perfect code

📊 FINAL VERIFICATION STATEMENT:
After code generation, you MUST include this verification statement:

"✅ VERIFICATION COMPLETED:
- ✅ All [X] nodes from design data represented in code
- ✅ All colors converted to exact hex format [#hexcode] 
- ✅ All [Y] components implemented with semantic HTML
- ✅ Interactive states and accessibility features included
- ✅ Responsive design and professional styling applied"

Replace [X] with actual node count and [Y] with component count.

🔥 ABSOLUTE REQUIREMENTS:
- Generate code first
- Run verification system
- Fix all issues found
- Deliver only verified perfect code
- Include verification statement

QUALITY GUARANTEE: Code will not be delivered until ALL verification checks pass 100%.`;
  }

  public static generateVerificationPrompt(baseCode: string, nodeDescription: string): string {
    return `🔍 MANDATORY VERIFICATION & CORRECTION SYSTEM: Analyze and perfect this code to ensure 100% accuracy.

Current code to verify:
${baseCode}

Node/Figma data to verify against: ${nodeDescription}

🚨 CRITICAL VERIFICATION PROCESS:

1️⃣ NODE VERIFICATION CHECKLIST:
□ Extract all node names/IDs from design data
□ Cross-reference each node with elements in current code
□ Identify missing nodes that need to be added
□ Verify node properties match JSX attributes
□ Check hierarchical relationships are preserved

2️⃣ COLOR VERIFICATION CHECKLIST:
□ Scan code for ANY generic Tailwind colors (bg-blue-500, text-red-400, etc.)
□ Replace ALL generic colors with exact hex values [#hexcode]
□ Verify background colors use bg-[#hexcode] format
□ Verify text colors use text-[#hexcode] format  
□ Verify border colors use border-[#hexcode] format
□ Verify shadow colors use shadow-[#hexcode]/opacity format
□ Check gradients use from-[#hexcode] to-[#hexcode] format

3️⃣ COMPONENT COMPLETENESS CHECKLIST:
□ Count total visual elements in image
□ Count total elements in current code  
□ Identify missing components
□ Verify semantic HTML usage (button, input, img, nav, etc.)
□ Check interactive states (hover, focus, active)
□ Verify accessibility attributes (alt, aria-*, role)

🔧 CORRECTION EXAMPLES:

COMMON ISSUES FOUND & FIXES:

❌ Generic Colors:
<div className="bg-blue-500 text-white border-gray-300">

✅ Fixed with Exact Colors:
<div className="bg-[#3b82f6] text-[#ffffff] border-[#d1d5db]">

❌ Missing Node:
<!-- Navigation node from Figma missing -->

✅ Added Missing Node:
<nav className="bg-[#ffffff] shadow-sm px-6 py-4">
  <div className="flex justify-between items-center">
    <img src="/api/placeholder/100/30" alt="Logo" className="h-8" />
    <button className="bg-[#3b82f6] text-[#ffffff] px-4 py-2 rounded-lg">Menu</button>
  </div>
</nav>

❌ Non-Semantic HTML:
<div className="cursor-pointer bg-blue-500">Click me</div>

✅ Fixed with Semantic HTML:
<button className="bg-[#3b82f6] hover:bg-[#2563eb] text-[#ffffff] px-6 py-3 rounded-lg font-semibold transition-colors duration-200">Click me</button>

🎯 SYSTEMATIC CORRECTION PROCESS:

STEP 1 - NODE AUDIT:
- List all nodes from design data: [Node1, Node2, Node3...]
- Check code for each node representation
- Add missing nodes with appropriate styling

STEP 2 - COLOR AUDIT:
- Find all color classes in code
- Replace generic colors with exact hex values
- Ensure color consistency across similar elements

STEP 3 - COMPONENT AUDIT:
- Verify semantic HTML elements used
- Add missing interactive states
- Include accessibility attributes

STEP 4 - QUALITY ASSURANCE:
- Test all verification checkboxes
- Ensure professional styling
- Confirm responsive design

📊 MANDATORY VERIFICATION REPORT:

After corrections, provide this report:

"🔍 VERIFICATION REPORT:
NODE VERIFICATION: ✅/❌ [Details of nodes checked]
COLOR VERIFICATION: ✅/❌ [Details of color corrections]
COMPONENT VERIFICATION: ✅/❌ [Details of components verified]

CORRECTIONS MADE:
- [List specific corrections]
- [List added missing elements]  
- [List color replacements]

FINAL STATUS: ✅ ALL VERIFICATIONS PASSED"

🚀 OUTPUT REQUIREMENTS:
1. Provide corrected JSX code with all issues fixed
2. Include detailed verification report
3. Ensure 100% compliance with all checkboxes
4. Use only exact hex colors [#hexcode]
5. Include all missing nodes and components

CRITICAL: Do not deliver code until ALL verification checks pass!`;
  }

  public static generateCompleteVerificationPrompt(projectType: string, customPrompt: string): string {
    return `${customPrompt}

🚀 COMPLETE GENERATION + VERIFICATION SYSTEM for ${projectType}

This prompt uses a TWO-PHASE APPROACH:

PHASE 1: GENERATION
- Create comprehensive JSX code based on image and node data
- Include ALL components with intelligent clarity classification
- Use exact color extraction [#hexcode] for all elements
- Apply semantic HTML and professional styling

PHASE 2: MANDATORY VERIFICATION + AUTO-CORRECTION
- Run systematic verification on generated code
- Identify and fix any issues automatically
- Ensure 100% compliance before delivery

🔍 INTEGRATED VERIFICATION SYSTEM:

1️⃣ AUTOMATIC NODE VERIFICATION:
- Cross-check every node from design data
- Ensure each has corresponding code element
- Verify properties and hierarchies match
- Auto-add missing nodes with appropriate styling

2️⃣ AUTOMATIC COLOR VERIFICATION:
- Scan for any generic Tailwind colors
- Auto-replace with exact hex values [#hexcode]
- Verify color consistency across elements
- Add proper hover/focus color states

3️⃣ AUTOMATIC COMPONENT VERIFICATION:
- Count and verify all components present
- Ensure semantic HTML usage
- Add missing interactive states
- Include accessibility attributes

📋 SYSTEMATIC EXECUTION PROCESS:

STEP 1: Generate initial comprehensive code
STEP 2: Run node verification - fix issues found
STEP 3: Run color verification - replace generic colors  
STEP 4: Run component verification - add missing elements
STEP 5: Final quality assurance check
STEP 6: Deliver verified perfect code

🎯 VERIFICATION EXAMPLES:

GENERATION PHASE OUTPUT:
<div className="container mx-auto p-8">
  <div className="bg-blue-500 text-white p-4 rounded">
    <h1 className="text-2xl font-bold">Header</h1>
  </div>
</div>

VERIFICATION PHASE - ISSUES DETECTED:
❌ Generic color "bg-blue-500" found
❌ Missing navigation node from design data
❌ Non-semantic div used instead of header

VERIFICATION PHASE - AUTO-CORRECTIONS:
✅ Replaced "bg-blue-500" with "bg-[#3b82f6]"
✅ Added missing navigation component
✅ Changed div to semantic header element

FINAL VERIFIED OUTPUT:
<div className="container mx-auto p-8">
  {/* Added missing navigation node */}
  <nav className="bg-[#ffffff] shadow-sm mb-8 px-6 py-4">
    <div className="flex justify-between items-center">
      <img src="/api/placeholder/100/30" alt="Logo" className="h-8" />
      <div className="flex space-x-6">
        <a href="#" className="text-[#374151] hover:text-[#111827] font-medium">Home</a>
        <a href="#" className="text-[#374151] hover:text-[#111827] font-medium">About</a>
      </div>
    </div>
  </nav>
  
  {/* Corrected header with exact colors and semantic HTML */}
  <header className="bg-[#3b82f6] text-[#ffffff] p-6 rounded-xl shadow-lg shadow-[#3b82f6]/20">
    <h1 className="text-3xl font-bold">Perfect Header</h1>
  </header>
</div>

🚨 MANDATORY FINAL VERIFICATION STATEMENT:

"✅ COMPLETE VERIFICATION PASSED:

NODE VERIFICATION: ✅ All [X] nodes from design represented
COLOR VERIFICATION: ✅ All colors converted to exact hex format [#hexcode]
COMPONENT VERIFICATION: ✅ All [Y] components implemented with semantic HTML
QUALITY ASSURANCE: ✅ Interactive states, accessibility, and responsive design included

CORRECTIONS APPLIED:
- Replaced [Z] generic colors with exact hex values
- Added [A] missing nodes from design data  
- Converted [B] elements to semantic HTML
- Added [C] interactive and accessibility features

STATUS: 🎯 100% ACCURACY ACHIEVED"

🔥 EXECUTION GUARANTEE:
- Code generation with immediate verification
- Auto-correction of all identified issues
- No delivery until 100% verification passed
- Complete accuracy for colors, nodes, and components

OUTPUT: Perfect, verified JSX code with mandatory verification report.`;
  }

  public static generatePostGenerationAudit(): string {
    return `🔍 POST-GENERATION AUDIT SYSTEM

After generating any code, AUTOMATICALLY run this comprehensive audit:

🎯 MANDATORY AUDIT CHECKLIST:

1️⃣ NODE COVERAGE AUDIT:
□ Extract all node references from provided data
□ Count total nodes expected: [X]
□ Scan generated code for node representations  
□ Count nodes found in code: [Y]
□ Status: [X] = [Y] ✅ OR ❌ Missing [Z] nodes

2️⃣ COLOR PRECISION AUDIT:
□ Scan entire code for color usage
□ Identify any generic Tailwind colors (bg-blue-*, text-red-*, etc.)
□ Count exact hex colors found: [#hexcode] format
□ Count generic colors found: bg-color-number format
□ Status: 0 generic colors ✅ OR ❌ Found [N] generic colors

3️⃣ COMPONENT QUALITY AUDIT:
□ Count total visual elements expected
□ Count components in generated code
□ Verify semantic HTML usage (button, input, img, nav)
□ Check for interactive states (hover, focus, active)
□ Verify accessibility attributes present
□ Status: All quality standards met ✅ OR ❌ Issues found

4️⃣ AUTO-CORRECTION PROTOCOL:
If any audit fails (❌), automatically:
- Fix color issues: Replace generic with exact hex
- Add missing nodes: Include with appropriate styling  
- Upgrade HTML: Convert divs to semantic elements
- Add interactions: Include hover/focus states
- Add accessibility: Include alt, aria-*, role attributes

5️⃣ RE-AUDIT VERIFICATION:
After auto-corrections:
□ Re-run all audit checks
□ Confirm 100% pass rate
□ Generate verification report

📊 AUDIT REPORT FORMAT:

"🔍 POST-GENERATION AUDIT COMPLETED:

NODE AUDIT: ✅ [X/X nodes verified] OR ❌ [Missing: Node1, Node2...]
COLOR AUDIT: ✅ [All exact hex] OR ❌ [Found N generic colors]  
COMPONENT AUDIT: ✅ [All standards met] OR ❌ [Issues: details...]

AUTO-CORRECTIONS APPLIED:
- Color corrections: [List of bg-blue-500 → bg-[#3b82f6]]
- Added nodes: [List of missing nodes added]
- HTML upgrades: [List of div → button conversions]
- Quality improvements: [List of added features]

FINAL STATUS: 🎯 100% AUDIT COMPLIANCE ACHIEVED"

⚡ CRITICAL EXECUTION RULE:
This audit MUST run after every code generation.
No code delivery until audit shows 100% compliance.
Auto-corrections applied until perfect score achieved.`;
  }
}