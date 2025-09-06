# Credentials Folder

## The purpose of this folder is to store all credentials needed to log into your server and databases. This is important for many reasons. But the two most important reasons is
    1. Grading , servers and databases will be logged into to check code and functionality of application. Not changes will be unless directed and coordinated with the team.
    2. Help. If a class TA or class CTO needs to help a team with an issue, this folder will help facilitate this giving the TA or CTO all needed info AND instructions for logging into your team's server. 


# Below is a list of items required. Missing items will causes points to be deducted from multiple milestone submissions.

1. Server URL or IP:
<br>54.162.114.40
3. SSH username:
<br>ubuntu
6. SSH password or key.
<br>If a ssh key is used please upload the key to the credentials folder.
7. Database URL or IP and port used.
<br><strong> NOTE THIS DOES NOT MEAN YOUR DATABASE NEEDS A PUBLIC FACING PORT.</strong> But knowing the IP and port number will help with SSH tunneling into the database. The default port is more than sufficient for this class.
<br>54.162.114.40
<br>3306
   
8. Database username:
<br>team3-user
   
9. Database password:
<br>team3-password

10. Database name (basically the name that contains all your tables):
<br>team3_db
    
11. Instructions on how to use the above information.
<br><strong>SSH into the server</strong>
<br>ssh -i  path_to_pem_key ubuntu@54.162.114.40
<br><strong>Connect to the database locally</strong>
<br>mysql -u team3-user -p team3-db
<br><strong>Connect to the database remotely</strong>
<br>mysql -h 54.162.114.40 -P 3306 -u team3-user -p team3-db
   
# Most important things to Remember
## These values need to kept update to date throughout the semester. <br>
## <strong>Failure to do so will result it points be deducted from milestone submissions.</strong><br>
## You may store the most of the above in this README.md file. DO NOT Store the SSH key or any keys in this README.md file.







