"""Legacy DashScope CLI. All trial logic lives in openai_runner."""
from .openai_runner import main

if __name__ == "__main__":
    main(default_env="DASHSCOPE_API_KEY")
