import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Interface for diagram metadata stored in the database
 */
export interface DiagramMetadata {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  elementCount: number;
  filePath: string;
}

/**
 * Interface for user style preferences stored in the database
 */
export interface UserPreference {
  id: number;
  userId: string;
  profileName: string;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: string;
  strokeWidth: number;
  strokeStyle: string;
  roughness: number;
  opacity: number;
  fontFamily: string;
  fontSize: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Database manager for Excalidraw MCP Server
 * Handles SQLite database operations for diagram metadata and user preferences
 */
export class DatabaseManager {
  private db: Database.Database;
  private dataDir: string;
  private diagramsDir: string;

  /**
   * Initialize the database manager
   * @param dbPath - Path to the SQLite database file
   * @param dataDir - Directory for storing data files
   */
  constructor(dbPath: string, dataDir: string) {
    this.dataDir = dataDir;
    this.diagramsDir = path.join(dataDir, 'diagrams');

    // Ensure directories exist
    this.ensureDirectories();

    // Initialize database
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL'); // Enable Write-Ahead Logging for better concurrency
    this.initializeSchema();
  }

  /**
   * Ensure required directories exist
   */
  private ensureDirectories(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.diagramsDir)) {
      fs.mkdirSync(this.diagramsDir, { recursive: true });
    }
  }

  /**
   * Initialize database schema
   */
  private initializeSchema(): void {
    try {
      // Create diagrams table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS diagrams (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL,
          elementCount INTEGER NOT NULL DEFAULT 0,
          filePath TEXT NOT NULL UNIQUE
        )
      `);

      // Create user_preferences table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS user_preferences (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          userId TEXT NOT NULL,
          profileName TEXT NOT NULL,
          strokeColor TEXT NOT NULL DEFAULT '#000000',
          backgroundColor TEXT NOT NULL DEFAULT 'transparent',
          fillStyle TEXT NOT NULL DEFAULT 'solid',
          strokeWidth INTEGER NOT NULL DEFAULT 2,
          strokeStyle TEXT NOT NULL DEFAULT 'solid',
          roughness INTEGER NOT NULL DEFAULT 1,
          opacity INTEGER NOT NULL DEFAULT 100,
          fontFamily TEXT NOT NULL DEFAULT 'Virgil',
          fontSize INTEGER NOT NULL DEFAULT 20,
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL,
          UNIQUE(userId, profileName)
        )
      `);

      // Create indexes for better query performance
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_diagrams_name ON diagrams(name);
        CREATE INDEX IF NOT EXISTS idx_diagrams_updatedAt ON diagrams(updatedAt);
        CREATE INDEX IF NOT EXISTS idx_user_preferences_userId ON user_preferences(userId);
      `);
    } catch (error) {
      throw new Error(`Failed to initialize database schema: ${error}`);
    }
  }

  /**
   * Save diagram metadata to database
   * @param metadata - Diagram metadata to save
   */
  saveDiagramMetadata(metadata: DiagramMetadata): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO diagrams (id, name, createdAt, updatedAt, elementCount, filePath)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    try {
      stmt.run(
        metadata.id,
        metadata.name,
        metadata.createdAt,
        metadata.updatedAt,
        metadata.elementCount,
        metadata.filePath
      );
    } catch (error) {
      throw new Error(`Failed to save diagram metadata: ${error}`);
    }
  }

  /**
   * Get diagram metadata by ID
   * @param id - Diagram ID
   * @returns Diagram metadata or undefined if not found
   */
  getDiagramMetadata(id: string): DiagramMetadata | undefined {
    const stmt = this.db.prepare('SELECT * FROM diagrams WHERE id = ?');
    try {
      return stmt.get(id) as DiagramMetadata | undefined;
    } catch (error) {
      throw new Error(`Failed to get diagram metadata: ${error}`);
    }
  }

  /**
   * List all diagram metadata
   * @returns Array of diagram metadata
   */
  listDiagrams(): DiagramMetadata[] {
    const stmt = this.db.prepare('SELECT * FROM diagrams ORDER BY updatedAt DESC');
    try {
      return stmt.all() as DiagramMetadata[];
    } catch (error) {
      throw new Error(`Failed to list diagrams: ${error}`);
    }
  }

  /**
   * Delete diagram metadata from database
   * @param id - Diagram ID
   * @returns True if deleted, false if not found
   */
  deleteDiagramMetadata(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM diagrams WHERE id = ?');
    try {
      const result = stmt.run(id);
      return result.changes > 0;
    } catch (error) {
      throw new Error(`Failed to delete diagram metadata: ${error}`);
    }
  }

  /**
   * Save user preference
   * @param preference - User preference to save
   */
  saveUserPreference(preference: Omit<UserPreference, 'id'>): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO user_preferences 
      (userId, profileName, strokeColor, backgroundColor, fillStyle, strokeWidth, 
       strokeStyle, roughness, opacity, fontFamily, fontSize, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      stmt.run(
        preference.userId,
        preference.profileName,
        preference.strokeColor,
        preference.backgroundColor,
        preference.fillStyle,
        preference.strokeWidth,
        preference.strokeStyle,
        preference.roughness,
        preference.opacity,
        preference.fontFamily,
        preference.fontSize,
        preference.createdAt,
        preference.updatedAt
      );
    } catch (error) {
      throw new Error(`Failed to save user preference: ${error}`);
    }
  }

  /**
   * Get user preferences by user ID
   * @param userId - User ID
   * @returns Array of user preferences
   */
  getUserPreferences(userId: string): UserPreference[] {
    const stmt = this.db.prepare('SELECT * FROM user_preferences WHERE userId = ?');
    try {
      return stmt.all(userId) as UserPreference[];
    } catch (error) {
      throw new Error(`Failed to get user preferences: ${error}`);
    }
  }

  /**
   * Get user preference by user ID and profile name
   * @param userId - User ID
   * @param profileName - Profile name
   * @returns User preference or undefined if not found
   */
  getUserPreference(userId: string, profileName: string): UserPreference | undefined {
    const stmt = this.db.prepare(
      'SELECT * FROM user_preferences WHERE userId = ? AND profileName = ?'
    );
    try {
      return stmt.get(userId, profileName) as UserPreference | undefined;
    } catch (error) {
      throw new Error(`Failed to get user preference: ${error}`);
    }
  }

  /**
   * Delete user preference
   * @param userId - User ID
   * @param profileName - Profile name
   * @returns True if deleted, false if not found
   */
  deleteUserPreference(userId: string, profileName: string): boolean {
    const stmt = this.db.prepare(
      'DELETE FROM user_preferences WHERE userId = ? AND profileName = ?'
    );
    try {
      const result = stmt.run(userId, profileName);
      return result.changes > 0;
    } catch (error) {
      throw new Error(`Failed to delete user preference: ${error}`);
    }
  }

  /**
   * Get the diagrams directory path
   */
  getDiagramsDirectory(): string {
    return this.diagramsDir;
  }

  /**
   * Close the database connection
   */
  close(): void {
    this.db.close();
  }

  /**
   * Execute a transaction
   * @param fn - Function to execute within transaction
   */
  transaction<T>(fn: () => T): T {
    const transaction = this.db.transaction(fn);
    return transaction();
  }
}