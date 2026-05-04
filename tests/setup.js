// Vitest setup file
// Global test configuration and mocks

// Mock sql.js for tests
global.SQL = {
  Database: class MockDatabase {
    constructor() {
      this.data = new Map();
    }
    run() {}
    exec() { return []; }
    prepare() {
      return {
        getAsObject: () => ({}),
        free: () => {}
      };
    }
    export() { return new Uint8Array(); }
    close() {}
  }
};

// Mock File System Access API
global.showDirectoryPicker = async () => ({
  kind: 'directory',
  name: 'test-directory'
});

global.showOpenFilePicker = async () => ([{
  kind: 'file',
  name: 'test-file.jpg',
  getFile: async () => new File([''], 'test-file.jpg', { type: 'image/jpeg' })
}]);

// Made with Bob
