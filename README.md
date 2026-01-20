# Structurizr Studio

A modern, interactive web-based editor for creating and visualizing C4 architecture diagrams using the Structurizr DSL.

## ✨ Features

### 🎨 Interactive Diagram Editor
- **Live Preview**: Real-time diagram rendering as you type
- **Drag & Drop Positioning**: Manually position elements with visual feedback
- **Auto Layout**: Automatic layout with multiple algorithms (LR, TB, RL, BT)
- **Multiple View Types**: Support for System Context, Container, Component, and Dynamic views
- **Custom Styling**: Per-node and per-edge styling with color palettes

### 🎭 Presentation Mode
- **Step-by-Step Navigation**: Walk through dynamic views one interaction at a time
- **Visual Highlighting**: Current step highlighted in blue with animated arrows
- **Progressive Reveal**: Past steps remain visible, future steps hidden
- **Floating Controls**: Previous/Next/Exit buttons with step counter and descriptions

### 🎯 Advanced Editing
- **Syntax Highlighting**: Monaco Editor with DSL syntax support
- **Explorer Panel**: Navigate through workspace, views, and elements
- **Modifiers Panel**: Edit node shapes, colors, borders, and relationship styles
- **Theme Support**: Dark and light themes
- **Position Persistence**: Saves positions per view in localStorage

### 🔧 Developer Features
- **React Flow Integration**: Powered by React Flow for smooth interactions
- **Hot Module Replacement**: Instant updates during development
- **Export/Import**: Save and load DSL files
- **Responsive Design**: Works on desktop and tablet devices

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/rwngwn/strustu.git
cd strustu

# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## 📖 Usage

### Creating a Diagram

1. **Write DSL**: Use the left editor panel to write your Structurizr DSL
2. **View Diagram**: The right panel shows the live preview
3. **Position Elements**: Toggle "Position Mode" to drag elements
4. **Style Elements**: Select elements and use the Modifiers panel to customize

### Example DSL

```dsl
workspace "Big Bank plc" {
    model {
        customer = person "Personal Banking Customer"
        system = softwareSystem "Internet Banking System" {
            spa = container "Single-Page Application"
            api = container "API Application"
            database = container "Database"
        }
        
        customer -> spa "Uses"
        spa -> api "Makes API calls to"
        api -> database "Reads from and writes to"
    }
    
    views {
        systemContext system "SystemContext" {
            include *
        }
        
        container system "Containers" {
            include *
        }
    }
}
```

### Using Presentation Mode

1. Open a **Dynamic View**
2. Click the **"Present"** button in the toolbar
3. Use **Previous/Next** buttons to navigate through steps
4. Click **Exit** to return to normal view

In presentation mode:
- ✅ Current step's arrow animates in blue
- ✅ Previous steps remain visible
- ❌ Future steps are hidden
- 🔵 Active nodes highlighted with blue border

## 🎨 Styling

### Node Styling
- **Shapes**: Rounded Rectangle, Cylinder
- **Colors**: Background, border, text colors
- **Borders**: Width, style (solid, dashed, dotted)

### Relationship Styling
- **Line Types**: Normal, dashed, dotted
- **Colors**: Line and label colors
- **Arrows**: Various marker types (arrow, circle, diamond)
- **Thickness**: Customizable line width

## 🏗️ Architecture

### Tech Stack
- **React 18**: UI framework
- **Vite**: Build tool and dev server
- **React Flow**: Diagram rendering and interactions
- **Monaco Editor**: Code editor with syntax highlighting
- **Lucide React**: Icon library

### Project Structure
```
src/
├── components/
│   └── nodes/          # Custom node components
├── services/
│   ├── parser.js       # DSL parser
│   ├── c4Renderer.js   # Diagram rendering logic
│   └── themeInjector.js
├── constants/
│   └── colors.js       # Color palettes
├── App.jsx             # Main application
└── index.css           # Global styles
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- [Structurizr](https://structurizr.com/) - For the C4 model and DSL
- [React Flow](https://reactflow.dev/) - For the diagram interaction library
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - For the code editor

## 📞 Support

For issues and questions, please open an issue on GitHub.
