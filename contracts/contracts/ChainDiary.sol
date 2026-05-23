// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ChainDiary — Personal on-chain journal
contract ChainDiary {
    struct Entry {
        string title;
        string body;
        string mood;
        bool isPublic;
        uint256 timestamp;
    }

    mapping(address => Entry[]) private entries;
    address[] public diarists;
    mapping(address => bool) private hasDiary;
    uint256 public totalEntries;

    event EntryWritten(address indexed author, uint256 index, bool isPublic, uint256 timestamp);

    function write(string calldata title, string calldata body, string calldata mood, bool isPublic) external {
        require(bytes(title).length > 0, "No title");
        require(bytes(body).length > 0, "No body");
        if (!hasDiary[msg.sender]) {
            diarists.push(msg.sender);
            hasDiary[msg.sender] = true;
        }
        entries[msg.sender].push(Entry(title, body, mood, isPublic, block.timestamp));
        totalEntries++;
        emit EntryWritten(msg.sender, entries[msg.sender].length - 1, isPublic, block.timestamp);
    }

    function getEntryCount(address author) external view returns (uint256) {
        return entries[author].length;
    }

    function getEntry(address author, uint256 index) external view returns (
        string memory title, string memory body, string memory mood, bool isPublic, uint256 timestamp
    ) {
        Entry storage e = entries[author][index];
        require(e.isPublic || author == msg.sender, "Private entry");
        return (e.title, e.body, e.mood, e.isPublic, e.timestamp);
    }

    function getPublicEntries(address author) external view returns (
        string[] memory titles, string[] memory moods, bool[] memory isPublics, uint256[] memory timestamps
    ) {
        Entry[] storage all = entries[author];
        uint256 count = 0;
        for (uint256 i = 0; i < all.length; i++) if (all[i].isPublic) count++;
        titles = new string[](count);
        moods = new string[](count);
        isPublics = new bool[](count);
        timestamps = new uint256[](count);
        uint256 j = 0;
        for (uint256 i = 0; i < all.length; i++) {
            if (all[i].isPublic) {
                titles[j] = all[i].title;
                moods[j] = all[i].mood;
                isPublics[j] = all[i].isPublic;
                timestamps[j] = all[i].timestamp;
                j++;
            }
        }
    }

    function getMyEntries() external view returns (
        string[] memory titles, string[] memory moods, bool[] memory isPublics, uint256[] memory timestamps
    ) {
        Entry[] storage all = entries[msg.sender];
        uint256 len = all.length;
        titles = new string[](len);
        moods = new string[](len);
        isPublics = new bool[](len);
        timestamps = new uint256[](len);
        for (uint256 i = 0; i < len; i++) {
            titles[i] = all[i].title;
            moods[i] = all[i].mood;
            isPublics[i] = all[i].isPublic;
            timestamps[i] = all[i].timestamp;
        }
    }

    function getRecentDiarists(uint256 count) external view returns (address[] memory) {
        uint256 len = diarists.length;
        uint256 n = count > len ? len : count;
        address[] memory result = new address[](n);
        for (uint256 i = 0; i < n; i++) result[i] = diarists[len - 1 - i];
        return result;
    }
}
