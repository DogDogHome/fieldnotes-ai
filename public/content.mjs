export const projects=[
 ['Relay · 任务助手','Relay · Task assistant','把一句需求拆成检索、起草和审批。尝试拒绝一次请求，看看它在哪里停下。','Turn a request into search, drafting and review. Decline the action and see where execution stops.','Tool calling|Human-in-the-loop|Ollama','agents/run.mjs'],
 ['Scout · 调研 Agent','Scout · Research agent','从六份工程资料中检索证据，沿引用回到原文。证据不足时，允许系统说不知道。','Explore six engineering sources, trace evidence back to the original and see when the system abstains.','Retrieval|Citations|Evals','agents/run.mjs'],
 ['Glyph · 手写数字分类','Glyph · Digit classifier','在 450 张留出图片里找到 7 个错例。看看五个近邻为什么会把数字认错。','Explore the seven misses in 450 held-out images and inspect how five neighbors voted.','Python|scikit-learn|k-NN','vision/train.py'],
 ['Frame · 多目标检测','Frame · Object detection','在合成场景里定位多个手写数字。拖动重叠阈值，观察重复框如何出现。','Locate handwritten digits in synthetic scenes. Adjust the overlap threshold to expose duplicate detections.','Sliding window|IoU|NMS','public/vision.mjs']
]
export const posts=[
 ['Agent 在哪里应该停下来？','Where should an agent stop?','AGENTS',[
 ['“帮我调研工具权限，发邮件给团队。”这句话包含两种成本截然不同的动作。查资料可以重试，发出去的邮件却很难收回。在 Relay 里，我把这个区别写进状态转换。','“Research tool permissions and email the team.” These actions have very different costs. A search is cheap to retry. An email is hard to take back. Relay encodes the distinction as a state transition.'],
 ['先保留原始意图','Preserve the original intent'],
 ['如果模型把用户请求改写成“写一封邮件”，审批标记可能随之消失。测试里我故意让模拟模型省略发送动作。规划器从原始请求判断是否要审批，模型改写不能直接改变这个标记。','A model might rewrite the task as “write an email” and lose the send intent. One test deliberately omits delivery from the tool arguments. The planner evaluates the original input so this rewrite cannot drop the review flag.'],
 ['拒绝也是成功的测试','A refusal can pass the test'],
 ['我把审批后的两个状态定为 cancelled 和 simulated。无论点哪一个，都不会连接邮箱。第二次提交同一个已处理的状态会报错。这个设计可以单测，但还不能保证两个并发请求只执行一次。','The two terminal states are cancelled and simulated. Neither contacts a mailbox. Reusing a completed state raises an error. That is testable, but it does not guarantee exactly-once execution across concurrent requests.'],
 ['如果要接入真实发送服务，我会先把审批和草稿摘要绑定，在数据库里用唯一键登记操作，再让独立执行器消费。关键词规则有漏判风险，真实写入必须在工具层默认拒绝。','Before connecting a real mail service I would bind approval to a digest of the draft, record a unique action key in a database and use a separate worker. Keyword rules miss cases, so a real write tool must deny by default.']]],
 ['调研助手给了引用，结论就可信吗？','Does a citation make a claim reliable?','RETRIEVAL',[
 ['我给 Scout 出了两道题。一道问 MCP 的工具权限，一道问明天的降雨量。资料库里没有天气数据，所以第二题的理想答案是空结果。','I gave Scout two queries, one about MCP permissions and another about tomorrow’s rainfall. There is no forecast in the collection, so an empty result is the desired outcome for the second query.'],
 ['先检查能验证的部分','Start with what can be verified'],
 ['六条资料各有一个稳定编号。检索时，出现在更少资料里的关键词得到更高权重。模型只能引用本次返回的编号。我让测试模型在只查到第 3 条时引用第 1 条，运行器会拒绝整个回答。','Each of the six notes has a stable ID. Retrieval gives more weight to terms shared by fewer notes. A model may only reference IDs returned in this run. In one fixture only source 3 is retrieved, but the answer cites source 1. The runner rejects the answer.'],
 ['编号正确仍可能答错','A valid ID can still be wrong'],
 ['“MCP 规定每一次调用都必须弹窗”可以附上一个真实链接，但链接本身无法证明这句话。下一步评测应该拆到单条主张，分别标注支持、矛盾和资料不足，并单独统计拒答是否合理。','“MCP requires a pop-up on every call” can be followed by a real link. The URL alone proves nothing. The next evaluation should label individual claims as supported, contradicted or missing evidence, and score abstention separately.']]],
 ['少了 245 个误报，代价是什么？','245 fewer false positives, at what cost?','VISION',[
 ['第一次跑检测器时，450 个目标里匹配了 433 个，却多报了 317 个框。我把框叠回图上，发现只截到数字下半截的窗口也会因为亮度够高而通过。','The first detector matched 433 of 450 objects but produced 317 false positives. Overlaying boxes exposed the problem. A window containing only the lower half of a digit could still collect enough bright pixels to pass.'],
 ['看看框外的一圈','Inspect the perimeter'],
 ['我在 8 × 8 窗口外多读一圈像素。外圈亮度总和达到 25 就排除窗口，再按得分做非极大值抑制。在同一批 150 张合成图上，误报降到 72，正确匹配仍为 433。匹配要求类别相同、IoU 至少 0.5，每个真值只用一次。','I added a one-pixel perimeter outside the 8 × 8 window. A sum of 25 or more discards the window before non-maximum suppression. On the same 150 composites, false positives fell to 72 with 433 matches. Matches require the same label and IoU of at least 0.5, with each target used once.'],
 ['这个数字能说明什么','What the result leaves open'],
 ['我用同一组图调过阈值，所以这里报告的是开发集结果。图中的数字等大、分开、背景干净。相邻字符挤在一起时，邻居的笔画可能落进外圈，让正确的框也被丢掉。下一轮应该把间距作为独立变量。','I tuned on these scenes, so these are development results. The digits are separate, uniform in scale and on clean backgrounds. Crowding them could put a neighbor’s strokes in the perimeter and discard a correct box. The next experiment should vary spacing independently.']]]
]
