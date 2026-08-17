    // const model = new ChatOpenAI({
    //   model: 'gpt-4o-mini',
    //   temperature: 0.7,
    //   configuration: {
    //     apiKey: process.env.OPENAI_API_KEY
    //   }
    // })

    // ★ 核心改动：指向本地 LM Studio 服务
    const model = new ChatOpenAI({
      // model: "deepseek-r1-0528-qwen3-8b",
      model: "qwen2.5-7b-instruct-1m",
      temperature: 0.7,
      configuration: {
        baseURL: "http://127.0.0.1:1234/v1",
        apiKey: "not-key-lm-studio",
      },
    });