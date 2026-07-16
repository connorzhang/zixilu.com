import os
import re

ROOT_DIR = r"I:\GIT\nodejs\coollearn"

def replace_in_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    new_content = content
    
    # 替换中文品牌名
    new_content = new_content.replace('酷学', '自习路')
    
    # 替换英文品牌名
    new_content = new_content.replace('CoolLearn', 'ZiXiLu')
    new_content = new_content.replace('coollearn', 'zixilu')
    
    # 替换 Slogan (中文)
    new_content = new_content.replace('互动课件学习乐园', '探索知识的每一步')
    new_content = new_content.replace('为小学到高中学生打造的互动课件学习乐园', '探索知识的每一步')
    new_content = new_content.replace('互动课件学习平台', '探索知识的每一步')
    
    # 替换 Slogan (英文)
    new_content = new_content.replace('An interactive courseware playground for K12 students', 'Every step of exploring knowledge')
    new_content = new_content.replace('Interactive Courseware Playground', 'Every Step of Exploring Knowledge')
    new_content = new_content.replace('Interactive courseware platform for K12 students', 'Every step of exploring knowledge')
    
    # app.js 里有个特例：siteSub: '酷学 · K12' 会被换成 '自习路 · K12'，这是 OK 的。

    if new_content != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated: {filepath}")

def main():
    include_exts = ['.js', '.html', '.css', '.md', '.json', '.mjs', '.svg']
    exclude_dirs = ['node_modules', '.git', 'courseware', 'deploy']

    for root, dirs, files in os.walk(ROOT_DIR):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        for file in files:
            if any(file.endswith(ext) for ext in include_exts):
                replace_in_file(os.path.join(root, file))

if __name__ == "__main__":
    main()
