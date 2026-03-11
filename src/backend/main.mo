import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // Attendance record type
  type Record = {
    staffName : Text;
    employeeId : Text;
    timestamp : Int;
    photoId : Text;
    punchType : Text; // "in" or "out"
  };

  // Comparison helper module for Record sorting
  module Record {
    public func compare(r1 : Record, r2 : Record) : Order.Order {
      Int.compare(r1.timestamp, r2.timestamp);
    };
  };

  // User profile type
  public type UserProfile = {
    name : Text;
    employeeId : Text;
  };

  // Persistent storage map for records (reference to Record instances)
  let records = Map.empty<Text, Record>();

  // Punch status type and persistent map
  type PunchStatus = {
    isPunchedIn : Bool;
    lastPunchTime : Int;
  };
  let punchStatus = Map.empty<Text, PunchStatus>();

  // User profiles map
  let userProfiles = Map.empty<Principal, UserProfile>();

  // Initialization and mixins
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // User profile management functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Attendance functions
  public shared ({ caller }) func punch(staffName : Text, employeeId : Text, photoId : Text, punchType : Text) : async () {
    // Only authenticated users can punch in/out
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can punch in/out");
    };

    // Verify that the caller is punching for their own employeeId
    switch (userProfiles.get(caller)) {
      case (?profile) {
        if (profile.employeeId != employeeId) {
          Runtime.trap("Unauthorized: Can only punch for your own employee ID");
        };
      };
      case (null) {
        Runtime.trap("User profile not found. Please create a profile first.");
      };
    };

    // Validate punchType
    if (punchType != "in" and punchType != "out") {
      Runtime.trap("Invalid punch type");
    };

    // Check punch status only if punchType is "in"
    if (punchType == "in") {
      switch (punchStatus.get(employeeId)) {
        case (?status) {
          if (status.isPunchedIn) {
            Runtime.trap("Already punched in");
          };
        };
        case (null) {};
      };
    };

    // Create attendance record
    let record : Record = {
      staffName;
      employeeId;
      timestamp = Time.now();
      photoId;
      punchType;
    };

    // Store record in persistent map
    records.add(record.timestamp.toText(), record);

    // Update punch status
    if (punchType == "in") {
      let status : PunchStatus = {
        isPunchedIn = true;
        lastPunchTime = Time.now();
      };
      punchStatus.add(employeeId, status);
    } else {
      // Update status for "out" punch
      let status : PunchStatus = {
        isPunchedIn = false;
        lastPunchTime = Time.now();
      };
      punchStatus.add(employeeId, status);
    };
  };

  public query ({ caller }) func getAllRecords() : async [Record] {
    // Admin only
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all records");
    };

    // Convert persistent Map values to Array and sort
    records.values().toArray().sort();
  };

  public query ({ caller }) func getRecordsByEmployeeId(employeeId : Text) : async [Record] {
    // Users can only view their own records, admins can view any
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      // Verify caller is requesting their own records
      switch (userProfiles.get(caller)) {
        case (?profile) {
          if (profile.employeeId != employeeId) {
            Runtime.trap("Unauthorized: Can only view your own attendance records");
          };
        };
        case (null) {
          Runtime.trap("User profile not found");
        };
      };
    };

    // Filter and convert records to Array
    let filteredRecords = records.values().filter(
      func(record) {
        record.employeeId == employeeId;
      }
    );
    filteredRecords.toArray();
  };

  public query ({ caller }) func getRecordsByDateRange(startTimestamp : Int, endTimestamp : Int) : async [Record] {
    // Admin only - can query all records by date range
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can query records by date range");
    };

    // Filter and convert records to Array
    let filteredRecords = records.values().filter(
      func(record) {
        record.timestamp >= startTimestamp and record.timestamp <= endTimestamp;
      }
    );
    filteredRecords.toArray();
  };

  public query ({ caller }) func getPunchStatus(employeeId : Text) : async Bool {
    // Users can only check their own status, admins can check any
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      switch (userProfiles.get(caller)) {
        case (?profile) {
          if (profile.employeeId != employeeId) {
            Runtime.trap("Unauthorized: Can only check your own punch status");
          };
        };
        case (null) {
          Runtime.trap("User profile not found");
        };
      };
    };

    switch (punchStatus.get(employeeId)) {
      case (?status) { status.isPunchedIn };
      case (null) { false };
    };
  };

  public query ({ caller }) func getRecord(recordId : Text) : async Record {
    // Admin only - individual record access
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view individual records");
    };

    switch (records.get(recordId)) {
      case (null) { Runtime.trap("Record does not exist") };
      case (?record) { record };
    };
  };

  public shared ({ caller }) func deleteRecord(id : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can delete records");
    };
    switch (records.get(id)) {
      case (null) { Runtime.trap("Record does not exist") };
      case (?_) { records.remove(id) };
    };
  };
};
