# Contributing to ExpenseApp - Modern Expense Tracker

First off, thank you for considering contributing to ExpenseApp! 🎉

## 🤝 How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates. When creating a bug report, include:

- **Clear title and description**
- **Steps to reproduce** the behavior
- **Expected vs actual behavior**
- **Screenshots** if applicable
- **Browser and OS version**
- **Console errors** if any

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, include:

- **Clear title and description**
- **Use case**: Why would this be useful?
- **Proposed solution**: How should it work?
- **Alternatives considered**
- **Mockups or examples** if applicable

### Pull Requests

1. **Fork the repo** and create your branch from `main`
2. **Make your changes** following our coding standards
3. **Test thoroughly** across different browsers
4. **Update documentation** if needed
5. **Ensure code quality** (no console errors, clean code)
6. **Submit your PR** with a clear description

## 💻 Development Setup

1. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/expense-tracker.git
   cd expense-tracker
   ```

2. Run a local server:
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx http-server
   ```

3. Open `http://localhost:8000` in your browser

## 📝 Coding Standards

### JavaScript
- Use ES6+ features
- Use `const` and `let`, avoid `var`
- Use arrow functions where appropriate
- Add JSDoc comments for complex functions
- Handle errors gracefully
- Keep functions small and focused

### CSS
- Use BEM naming convention
- Mobile-first approach
- Use CSS variables for theming
- Keep specificity low
- Comment complex sections

### HTML
- Semantic HTML5 elements
- Accessibility first (ARIA labels)
- Valid HTML (no unclosed tags)
- Meaningful class names

### File Organization
- Keep related code together
- One feature per file when possible
- Use descriptive file names
- Update imports when adding files

## 🧪 Testing Checklist

Before submitting a PR, test:

- ✅ Feature works in Chrome, Firefox, Safari, Edge
- ✅ Mobile responsive (test on actual device if possible)
- ✅ Keyboard navigation works
- ✅ No console errors or warnings
- ✅ Offline functionality (PWA)
- ✅ Dark mode compatibility
- ✅ Accessibility (screen reader friendly)

## 📋 Commit Messages

Use clear and meaningful commit messages:

- `feat: Add category filtering to reports`
- `fix: Resolve budget calculation error`
- `docs: Update installation instructions`
- `style: Format expense-tracker.js`
- `refactor: Simplify data export logic`
- `perf: Optimize chart rendering`
- `test: Add budget validation tests`

## 🎯 Priority Areas

We'd especially welcome contributions in:

- 🌍 **Internationalization**: Multi-language support
- 📱 **Mobile optimization**: Better touch interactions
- ♿ **Accessibility**: WCAG 2.1 AA compliance
- 📊 **New chart types**: More visualization options
- 🔒 **Security**: Security audits and improvements
- 📝 **Documentation**: Tutorials and guides
- 🧪 **Testing**: Unit and integration tests

## ❓ Questions?

Feel free to open an issue with the `question` label or reach out to the maintainers.

## 📜 Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Help others learn and grow

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for making ExpenseApp better! 🙌**
